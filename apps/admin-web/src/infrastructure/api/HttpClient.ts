import { useAppStore } from "../store/useAppStore"

interface RequestOptions extends RequestInit {
  skipAuth?: boolean
}

class HttpClient {
  private baseUrl: string
  private isRefreshing = false
  private refreshSubscribers: ((token: string) => void)[] = []

  constructor(baseUrl: string = process.env.NEXT_PUBLIC_API_GATEWAY_URL || "http://localhost:3000") {
    this.baseUrl = baseUrl
  }

  private getAuthHeaders(options?: RequestOptions): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    }

    if (!options?.skipAuth) {
      const state = useAppStore.getState()
      if (state.accessToken) {
        headers["Authorization"] = `Bearer ${state.accessToken}`
      }
      if (state.currentOrganizationId) {
        headers["X-Organization-Id"] = state.currentOrganizationId
      }
      if (state.currentHotelId) {
        headers["X-Hotel-Id"] = state.currentHotelId
      }
    }

    return headers
  }

  private subscribeTokenRefresh(cb: (token: string) => void) {
    this.refreshSubscribers.push(cb)
  }

  private onTokenRefreshed(token: string) {
    this.refreshSubscribers.forEach((cb) => cb(token))
    this.refreshSubscribers = []
  }

  private async refreshAccessToken(): Promise<string | null> {
    const state = useAppStore.getState()
    const refreshToken = state.refreshToken

    if (!refreshToken) {
      return null
    }

    try {
      const authServiceUrl = process.env.NEXT_PUBLIC_AUTH_SERVICE_URL || "http://localhost:3001"
      const response = await fetch(`${authServiceUrl}/api/v1/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refreshToken }),
      })

      if (!response.ok) {
        throw new Error("Failed to refresh token")
      }

      const data = await response.json()
      const { accessToken: newAccessToken, refreshToken: newRefreshToken, user } = data.data || data

      if (newAccessToken && newRefreshToken && user) {
        state.setAuth(newAccessToken, newRefreshToken, user)
        return newAccessToken
      }
      
      return null
    } catch (error) {
      console.error("[HttpClient] Token refresh failed:", error)
      state.logout()
      return null
    }
  }

  public async request<T = any>(path: string, options?: RequestOptions): Promise<T> {
    const url = path.startsWith("http") ? path : `${this.baseUrl}${path}`
    const headers = {
      ...this.getAuthHeaders(options),
      ...options?.headers,
    }

    const config: RequestInit = {
      ...options,
      headers,
    }

    try {
      const response = await fetch(url, config)

      if (response.status === 401 && !options?.skipAuth) {
        // Handle token expiration & automatic refresh
        if (this.isRefreshing) {
          // Queue other parallel requests while token is refreshing
          return new Promise<T>((resolve, reject) => {
            this.subscribeTokenRefresh(async (token: string) => {
              try {
                const retryHeaders = {
                  ...this.getAuthHeaders(options),
                  ...options?.headers,
                  "Authorization": `Bearer ${token}`,
                }
                const retryResponse = await fetch(url, { ...config, headers: retryHeaders })
                if (!retryResponse.ok) {
                  throw new Error(`Request failed after refresh: ${retryResponse.statusText}`)
                }
                resolve(await retryResponse.json())
              } catch (err) {
                reject(err)
              }
            })
          })
        }

        this.isRefreshing = true

        try {
          const newToken = await this.refreshAccessToken()
          if (!newToken) {
            throw new Error("Unauthorized: Session Expired")
          }

          this.onTokenRefreshed(newToken)

          // Now retry the original request for the initiator
          const retryHeaders = {
            ...this.getAuthHeaders(options),
            ...options?.headers,
            "Authorization": `Bearer ${newToken}`,
          }
          const retryResponse = await fetch(url, { ...config, headers: retryHeaders })
          if (!retryResponse.ok) {
            const errBody = await retryResponse.json().catch(() => ({}))
            throw new Error(errBody.message || `Request failed after refresh: ${retryResponse.status}`)
          }
          return await retryResponse.json()
        } catch (err) {
          throw err
        } finally {
          this.isRefreshing = false
        }
      }

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}))
        throw new Error(errBody.message || `HTTP error! status: ${response.status}`)
      }

      // Handle empty responses
      if (response.status === 204) {
        return {} as T
      }

      return await response.json()
    } catch (error) {
      console.error(`[HttpClient] Request to ${path} failed:`, error)
      throw error
    }
  }

  public get<T = any>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: "GET" })
  }

  public post<T = any>(path: string, body: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: "POST",
      body: JSON.stringify(body),
    })
  }

  public put<T = any>(path: string, body: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: "PUT",
      body: JSON.stringify(body),
    })
  }

  public delete<T = any>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: "DELETE" })
  }
}

export const httpClient = new HttpClient()
