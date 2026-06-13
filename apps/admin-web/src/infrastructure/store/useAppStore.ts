import { create } from "zustand"

export interface UserProfile {
  id: string
  email: string
  role: string
  firstName?: string
  lastName?: string
}

interface AppStoreState {
  // Authentication State
  accessToken: string | null
  refreshToken: string | null
  user: UserProfile | null
  isAuthenticated: boolean

  // Tenant / Organization Context
  currentOrganizationId: string | null
  currentHotelId: string | null

  // Actions
  setAuth: (accessToken: string, refreshToken: string, user: UserProfile) => void
  setOrganizationId: (orgId: string | null) => void
  setHotelId: (hotelId: string | null) => void
  logout: () => void
  hydrateFromCookies: () => void
}

// Helper to get cookies on client side
const getCookie = (name: string): string | null => {
  if (typeof window === "undefined") return null
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) {
    return parts.pop()?.split(";").shift() || null
  }
  return null
}

// Helper to set cookies on client side
const setCookie = (name: string, value: string, maxAgeSeconds: number = 3600) => {
  if (typeof window === "undefined") return
  document.cookie = `${name}=${value}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`
}

// Helper to delete cookies
const deleteCookie = (name: string) => {
  if (typeof window === "undefined") return
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`
}

export const useAppStore = create<AppStoreState>((set) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  isAuthenticated: false,
  currentOrganizationId: null,
  currentHotelId: null,

  setAuth: (accessToken, refreshToken, user) => {
    setCookie("accessToken", accessToken, 1800) // 30 mins
    setCookie("refreshToken", refreshToken, 604800) // 7 days
    setCookie("userRole", user.role, 604800)
    
    set({
      accessToken,
      refreshToken,
      user,
      isAuthenticated: true,
    })
  },

  setOrganizationId: (orgId) => {
    if (orgId) {
      setCookie("organizationId", orgId, 604800)
    } else {
      deleteCookie("organizationId")
    }
    set({ currentOrganizationId: orgId })
  },

  setHotelId: (hotelId) => {
    if (hotelId) {
      setCookie("hotelId", hotelId, 604800)
    } else {
      deleteCookie("hotelId")
    }
    set({ currentHotelId: hotelId })
  },

  logout: () => {
    deleteCookie("accessToken")
    deleteCookie("refreshToken")
    deleteCookie("userRole")
    deleteCookie("organizationId")
    deleteCookie("hotelId")
    
    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
      currentOrganizationId: null,
      currentHotelId: null,
    })
  },

  hydrateFromCookies: () => {
    const accessToken = getCookie("accessToken")
    const refreshToken = getCookie("refreshToken")
    const role = getCookie("userRole")
    const organizationId = getCookie("organizationId")
    const hotelId = getCookie("hotelId")

    if (accessToken && refreshToken) {
      set({
        accessToken,
        refreshToken,
        isAuthenticated: true,
        currentOrganizationId: organizationId,
        currentHotelId: hotelId,
        user: role ? { id: "hydrated-id", email: "", role } : null
      })
    }
  }
}))
