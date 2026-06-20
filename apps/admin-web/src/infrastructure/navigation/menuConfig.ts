import { User } from "../store/auth-store"

export interface MenuItem {
  key: string
  titleKey: string // Key for i18n translation lookup
  href: string
  iconName: string
  roles: User["role"][]
}

export const navigationMenuConfig: MenuItem[] = [
  {
    key: "dashboard",
    titleKey: "menu.dashboard",
    href: "/dashboard",
    iconName: "LayoutDashboard",
    roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "REVENUE_TEAM", "HOUSEKEEPER"]
  },
  {
    key: "bookings",
    titleKey: "menu.bookings",
    href: "/bookings",
    iconName: "Calendar",
    roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK"]
  },
  {
    key: "inventory",
    titleKey: "menu.inventory",
    href: "/inventory",
    iconName: "Bed",
    roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "REVENUE_TEAM"]
  },
  {
    key: "guests",
    titleKey: "menu.guests",
    href: "/guests",
    iconName: "Users",
    roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK"]
  },
  {
    key: "housekeeping",
    titleKey: "menu.housekeeping",
    href: "/housekeeping",
    iconName: "Brush",
    roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "HOUSEKEEPER"]
  },
  {
    key: "analytics",
    titleKey: "menu.analytics",
    href: "/analytics",
    iconName: "BarChart3",
    roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "REVENUE_TEAM"]
  },
  {
    key: "payments",
    titleKey: "menu.payments",
    href: "/payments",
    iconName: "CreditCard",
    roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER"]
  },
  {
    key: "settings",
    titleKey: "menu.settings",
    href: "/settings",
    iconName: "Settings",
    roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER"]
  },
  {
    key: "profile",
    titleKey: "menu.profile",
    href: "/profile",
    iconName: "User",
    roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "REVENUE_TEAM", "HOUSEKEEPER"]
  }
]

export function getFilteredNavigationMenu(role: User["role"]): MenuItem[] {
  return navigationMenuConfig.filter((item) => item.roles.includes(role))
}

export function isRouteAllowed(role: string, pathname: string): boolean {
  // Normalize role from database naming format to UI naming format
  let normalizedRole = role
  if (role === "ORG_ADMIN") normalizedRole = "ORGANIZATION_ADMIN"
  if (role === "HOUSEKEEPING") normalizedRole = "HOUSEKEEPER"

  // Normalize pathname to strip dynamic locale prefix
  const cleanPath = pathname.replace(/^\/(en|es|fr|de|ar)/, "") || "/"
  
  // Root path is allowed as it redirects to dashboard
  if (cleanPath === "/" || cleanPath === "") return true

  // Find if route matches any config route prefix
  const matchingItem = navigationMenuConfig.find((item) => {
    if (item.href === "/dashboard") {
      return cleanPath.startsWith("/dashboard")
    }
    return cleanPath.startsWith(item.href)
  })

  // If no matching item config is found, default to true or false depending on policy.
  // Here we allow it if it's profile or custom, but restrict if it is in config and roles mismatch
  if (matchingItem) {
    return matchingItem.roles.includes(normalizedRole as any)
  }

  return true
}
