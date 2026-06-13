import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface Hotel {
  id: string
  organizationId: string
  name: string
  code: string
}

interface HotelState {
  hotels: Hotel[]
  activeHotelId: string | null
  setHotels: (hotels: Hotel[]) => void
  setActiveHotelId: (id: string | null) => void
  hydrateHotel: () => void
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

const setCookie = (name: string, value: string, maxAgeSeconds: number = 604800) => {
  if (typeof window === "undefined") return
  document.cookie = `${name}=${value}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`
}

const deleteCookie = (name: string) => {
  if (typeof window === "undefined") return
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`
}

export const useHotelStore = create<HotelState>()(
  persist(
    (set) => ({
      hotels: [
        { id: "hotel-bangalore", organizationId: "org-stayflexi", name: "Stayflexi Grand Bangalore", code: "BLR_GRAND" },
        { id: "hotel-hyderabad", organizationId: "org-stayflexi", name: "Stayflexi Hyderabad Premium", code: "HYD_PREM" },
        { id: "hotel-tirupati", organizationId: "org-devulapalli", name: "Stayflexi Tirupati Suite", code: "TPT_SUITE" }
      ],
      activeHotelId: null,

      setHotels: (hotels) => set({ hotels }),
      
      setActiveHotelId: (id) => {
        if (id) {
          setCookie("hotelId", id)
        } else {
          deleteCookie("hotelId")
        }
        set({ activeHotelId: id })
      },

      hydrateHotel: () => {
        const hotelId = getCookie("hotelId")
        if (hotelId) {
          set({ activeHotelId: hotelId })
        }
      }
    }),
    {
      name: "stayflexi-hotel-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
)
