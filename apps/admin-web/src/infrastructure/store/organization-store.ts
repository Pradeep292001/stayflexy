import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface Organization {
  id: string
  name: string
  code: string
}

interface OrganizationState {
  organizations: Organization[]
  activeOrganizationId: string | null
  setOrganizations: (orgs: Organization[]) => void
  setActiveOrganizationId: (id: string | null) => void
  hydrateOrganization: () => void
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

export const useOrganizationStore = create<OrganizationState>()(
  persist(
    (set) => ({
      organizations: [
        { id: "org-smartflexi", name: "Smartflexi Corporate Group", code: "SMARTFLEXI" },
        { id: "org-devulapalli", name: "Devulapalli Resorts Ltd", code: "DEVULAPALLI" },
        { id: "org-airport", name: "Stayflexy Airport Inn", code: "AIRPORT" }
      ],
      activeOrganizationId: null,

      setOrganizations: (organizations) => set({ organizations }),
      
      setActiveOrganizationId: (id) => {
        if (id) {
          setCookie("organizationId", id)
        } else {
          deleteCookie("organizationId")
        }
        set({ activeOrganizationId: id })
      },

      hydrateOrganization: () => {
        const orgId = getCookie("organizationId")
        if (orgId) {
          set({ activeOrganizationId: orgId })
        }
      }
    }),
    {
      name: "smartflexi-organization-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
)
