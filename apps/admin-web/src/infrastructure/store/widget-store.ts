import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import { User } from "./auth-store"

export interface WidgetConfig {
  id: string
  name: string
  visible: boolean
  roles: User["role"][]
}

interface WidgetState {
  widgets: WidgetConfig[]
  toggleWidgetVisibility: (id: string) => void
  setWidgetVisibility: (id: string, visible: boolean) => void
  resetWidgets: () => void
}

const defaultWidgets: WidgetConfig[] = [
  { id: "kpi-metrics", name: "KPI Overview Metrics", visible: true, roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "REVENUE_TEAM", "HOUSEKEEPER"] },
  { id: "occupancy", name: "Occupancy Rate Gauge", visible: true, roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "REVENUE_TEAM"] },
  { id: "arrivals", name: "Arrivals Board", visible: true, roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK"] },
  { id: "departures", name: "Departures Board", visible: true, roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK"] },
  { id: "revenue", name: "Revenue Analysis Chart", visible: true, roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "REVENUE_TEAM"] },
  { id: "room-status", name: "Room Condition Summary", visible: true, roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "HOUSEKEEPER"] },
  { id: "housekeeping", name: "Cleaning Assignment Queue", visible: true, roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "HOUSEKEEPER"] },
  { id: "notifications", name: "Recent Operations Alerts", visible: true, roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "REVENUE_TEAM", "HOUSEKEEPER"] },
  { id: "activity-feed", name: "Real-time Operations Feed", visible: true, roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "REVENUE_TEAM", "HOUSEKEEPER"] },
  { id: "quick-actions", name: "Quick Front-Desk Actions", visible: true, roles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK"] }
]

export const useWidgetStore = create<WidgetState>()(
  persist(
    (set) => ({
      widgets: defaultWidgets,

      toggleWidgetVisibility: (id) =>
        set((state) => ({
          widgets: state.widgets.map((w) =>
            w.id === id ? { ...w, visible: !w.visible } : w
          )
        })),

      setWidgetVisibility: (id, visible) =>
        set((state) => ({
          widgets: state.widgets.map((w) =>
            w.id === id ? { ...w, visible } : w
          )
        })),

      resetWidgets: () => set({ widgets: defaultWidgets })
    }),
    {
      name: "smartflexi-widgets-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
)
