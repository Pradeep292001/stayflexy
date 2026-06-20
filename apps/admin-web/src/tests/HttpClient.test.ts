import { httpClient } from "../infrastructure/api/HttpClient"
import { useAppStore } from "../infrastructure/store/useAppStore"

describe("HttpClient Foundation Tests", () => {
  let originalFetch: typeof global.fetch

  beforeAll(() => {
    originalFetch = global.fetch
  })

  beforeEach(() => {
    jest.clearAllMocks()
    useAppStore.getState().logout()
    // Mock global.fetch
    global.fetch = jest.fn()
  })

  afterAll(() => {
    global.fetch = originalFetch
  })

  test("should append content-type headers by default", async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    })

    const result = await httpClient.get("/test-endpoint")

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:3000/test-endpoint",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
      })
    )
    expect(result).toEqual({ success: true })
  })

  test("should inject auth and tenant headers from the Zustand store", async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ data: "secure" }),
    })

    const store = useAppStore.getState()
    store.setAuth("test-access-token", "test-refresh-token", {
      id: "u-1",
      email: "operator@smartflexi.com",
      role: "HOTEL_OPERATOR",
    })
    store.setOrganizationId("org-123")
    store.setHotelId("hotel-456")

    await httpClient.get("/secure-endpoint")

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:3000/secure-endpoint",
      expect.objectContaining({
        headers: expect.objectContaining({
          "Authorization": "Bearer test-access-token",
          "X-Organization-Id": "org-123",
          "X-Hotel-Id": "hotel-456",
        }),
      })
    )
  })

  test("should attempt to refresh token on 401 error and retry original request", async () => {
    const store = useAppStore.getState()
    store.setAuth("expired-token", "valid-refresh-token", {
      id: "u-1",
      email: "operator@smartflexi.com",
      role: "HOTEL_OPERATOR",
    })

    // 1st request call: returns 401 Unauthorized
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ message: "Token expired" }),
    })

    // 2nd call (inside refreshAccessToken): returns new tokens
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          accessToken: "new-access-token",
          refreshToken: "new-refresh-token",
          user: { id: "u-1", email: "operator@smartflexi.com", role: "HOTEL_OPERATOR" },
        },
      }),
    })

    // 3rd call (retried request): returns success
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    })

    const result = await httpClient.get("/secure-endpoint")

    // Check that refresh endpoint was invoked
    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:3001/api/v1/auth/refresh",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ refreshToken: "valid-refresh-token" }),
      })
    )

    // Check that original request was retried with new token
    expect(global.fetch).toHaveBeenLastCalledWith(
      "http://localhost:3000/secure-endpoint",
      expect.objectContaining({
        headers: expect.objectContaining({
          "Authorization": "Bearer new-access-token",
        }),
      })
    )

    expect(result).toEqual({ success: true })
    expect(useAppStore.getState().accessToken).toBe("new-access-token")
  })
})
