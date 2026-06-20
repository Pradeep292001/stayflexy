import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface User {
  id: string
  email: string
  role: "SUPER_ADMIN" | "ORGANIZATION_ADMIN" | "HOTEL_MANAGER" | "FRONT_DESK" | "HOUSEKEEPER" | "REVENUE_TEAM"
  firstName: string
  lastName: string
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  setAuth: (accessToken: string, refreshToken: string, user: User) => void
  logout: () => void
  hydrateFromCookies: () => void
}

const getCookie = (name: string): string | null => {
  if (typeof window === "undefined") return null
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) {
    return parts.pop()?.split(";").shift() || null
  }
  return null
}

const setCookie = (name: string, value: string, maxAgeSeconds: number = 3600) => {
  if (typeof window === "undefined") return
  document.cookie = `${name}=${value}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`
}

const deleteCookie = (name: string) => {
  if (typeof window === "undefined") return
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      setAuth: (accessToken, refreshToken, userObj: any) => {
        const userId = userObj.userId || userObj.id
        const rawRole = userObj.primaryRole || userObj.role
        
        let role = rawRole as string
        if (role === "ORG_ADMIN") role = "ORGANIZATION_ADMIN"
        if (role === "HOUSEKEEPING") role = "HOUSEKEEPER"

        setCookie("accessToken", accessToken, 1800) // 30 mins
        setCookie("refreshToken", refreshToken, 604800) // 7 days
        setCookie("userRole", role, 604800)
        
        const normalizedUser: User = {
          id: userId,
          email: userObj.email,
          role: role as any,
          firstName: userObj.firstName,
          lastName: userObj.lastName,
        }

        set({ user: normalizedUser, accessToken, refreshToken, isAuthenticated: true })
      },

      logout: () => {
        deleteCookie("accessToken")
        deleteCookie("refreshToken")
        deleteCookie("userRole")
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false })
      },

      hydrateFromCookies: () => {
        const accessToken = getCookie("accessToken")
        const refreshToken = getCookie("refreshToken")
        let role = getCookie("userRole") as string | null

        if (accessToken && refreshToken && role && role !== "undefined" && role !== "null") {
          if (role === "ORG_ADMIN") role = "ORGANIZATION_ADMIN"
          if (role === "HOUSEKEEPING") role = "HOUSEKEEPER"

          set({
            accessToken,
            refreshToken,
            isAuthenticated: true,
            user: {
              id: "u-hydrated",
              email: "operator@smartflexi.com",
              role: role as any,
              firstName: "Smartflexi",
              lastName: "User"
            }
          })
        }
      }
    }),
    {
      name: "smartflexi-auth-storage",
      storage: createJSONStorage(() => sessionStorage), // session persistence
    }
  )
)
