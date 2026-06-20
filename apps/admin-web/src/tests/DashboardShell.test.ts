import { getFilteredNavigationMenu, isRouteAllowed } from "../infrastructure/navigation/menuConfig"
import { useAuthStore, User } from "../infrastructure/store/auth-store"
import { useOrganizationStore } from "../infrastructure/store/organization-store"
import { useHotelStore } from "../infrastructure/store/hotel-store"
import { useWorkspaceStore } from "../infrastructure/store/workspace-store"

describe("Dashboard Shell & Role-Based Navigation System Tests", () => {
  
  beforeEach(() => {
    // Clean up store states
    useAuthStore.getState().logout()
    useOrganizationStore.getState().setActiveOrganizationId(null)
    useHotelStore.getState().setActiveHotelId(null)
  })

  describe("Zustand Stores Integration", () => {
    test("should correctly update auth state and cookies on setAuth", () => {
      const auth = useAuthStore.getState()
      const devUser: User = {
        id: "u-dev",
        email: "manager@smartflexi.com",
        role: "HOTEL_MANAGER",
        firstName: "Smartflexi",
        lastName: "Manager"
      }

      auth.setAuth("acc-123", "ref-123", devUser)

      const updatedAuth = useAuthStore.getState()
      expect(updatedAuth.isAuthenticated).toBe(true)
      expect(updatedAuth.accessToken).toBe("acc-123")
      expect(updatedAuth.user).toEqual(devUser)
    })

    test("should clear auth state on logout", () => {
      const auth = useAuthStore.getState()
      auth.setAuth("acc-123", "ref-123", {
        id: "u-dev",
        email: "manager@smartflexi.com",
        role: "HOTEL_MANAGER",
        firstName: "Smartflexi",
        lastName: "Manager"
      })

      useAuthStore.getState().logout()

      const clearedAuth = useAuthStore.getState()
      expect(clearedAuth.isAuthenticated).toBe(false)
      expect(clearedAuth.accessToken).toBeNull()
      expect(clearedAuth.user).toBeNull()
    })

    test("should manage organization switcher lists and active selections", () => {
      const orgStore = useOrganizationStore.getState()
      expect(orgStore.organizations.length).toBeGreaterThan(0)

      orgStore.setActiveOrganizationId("org-devulapalli")
      expect(useOrganizationStore.getState().activeOrganizationId).toBe("org-devulapalli")
    })

    test("should manage hotel switcher selections", () => {
      const hotelStore = useHotelStore.getState()
      expect(hotelStore.hotels.length).toBeGreaterThan(0)

      hotelStore.setActiveHotelId("hotel-bangalore")
      expect(useHotelStore.getState().activeHotelId).toBe("hotel-bangalore")
    })

    test("should manage active operational workspace switching", () => {
      const workspaceStore = useWorkspaceStore.getState()
      expect(workspaceStore.workspaces.length).toBeGreaterThan(0)

      workspaceStore.setActiveWorkspaceId("ws-housekeeping")
      expect(useWorkspaceStore.getState().activeWorkspaceId).toBe("ws-housekeeping")
    })
  })

  describe("Role-Based Permission-Driven Navigation Rules", () => {
    test("Super Admin should have access to all 9 navigation menus", () => {
      const menus = getFilteredNavigationMenu("SUPER_ADMIN")
      expect(menus.length).toBe(9)
    })

    test("Housekeeper should have access to limited pages (dashboard, housekeeping, profile)", () => {
      const menus = getFilteredNavigationMenu("HOUSEKEEPER")
      const keys = menus.map(m => m.key)
      
      expect(keys).toContain("dashboard")
      expect(keys).toContain("housekeeping")
      expect(keys).toContain("profile")
      expect(keys).not.toContain("payments")
      expect(keys).not.toContain("settings")
    })

    test("Front Desk Staff should have access to check-in/out pipelines and deny admin configurations", () => {
      const menus = getFilteredNavigationMenu("FRONT_DESK")
      const keys = menus.map(m => m.key)

      expect(keys).toContain("bookings")
      expect(keys).toContain("guests")
      expect(keys).not.toContain("settings")
      expect(keys).not.toContain("payments")
    })

    test("Revenue Team should have access to inventory & analytics but restrict cleaning boards", () => {
      const menus = getFilteredNavigationMenu("REVENUE_TEAM")
      const keys = menus.map(m => m.key)

      expect(keys).toContain("inventory")
      expect(keys).toContain("analytics")
      expect(keys).not.toContain("housekeeping")
    })
  })

  describe("Route Protection Middleware Compatibility Checks", () => {
    test("should permit access to dashboard for housekeeping role", () => {
      const allowed = isRouteAllowed("HOUSEKEEPER", "/en/dashboard")
      expect(allowed).toBe(true)
    })

    test("should deny access to settings module for housekeeping role", () => {
      const allowed = isRouteAllowed("HOUSEKEEPER", "/en/settings")
      expect(allowed).toBe(false)
    })

    test("should permit access to bookings for Front Desk Staff", () => {
      const allowed = isRouteAllowed("FRONT_DESK", "/en/bookings")
      expect(allowed).toBe(true)
    })

    test("should deny access to billing/payments module for Front Desk Staff", () => {
      const allowed = isRouteAllowed("FRONT_DESK", "/en/payments")
      expect(allowed).toBe(false)
    })
  })
})
