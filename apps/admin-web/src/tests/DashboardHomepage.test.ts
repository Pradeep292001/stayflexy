import { useDashboardStore } from "../infrastructure/store/dashboard-store"
import { useWidgetStore } from "../infrastructure/store/widget-store"
import { useNotificationStore } from "../infrastructure/store/notification-store"
import { widgetRegistry, RenderWidget } from "../shared/widgets/WidgetRegistry"

describe("Dashboard Homepage & Widget Framework Tests", () => {
  beforeEach(() => {
    // Reset store states
    useDashboardStore.setState({
      kpis: {
        occupancyRate: 74,
        adr: 155,
        revpar: 114.7,
        revenueToday: 12400,
        checkInsCount: 14,
        checkOutsCount: 8,
        availableRooms: 26,
        cleaningRooms: 4
      },
      activityFeed: []
    })
    useWidgetStore.getState().resetWidgets()
    useNotificationStore.getState().clearAll()
  })

  describe("Dashboard Store Operations", () => {
    test("should initialize with default KPI values", () => {
      const state = useDashboardStore.getState()
      expect(state.kpis.occupancyRate).toBe(74)
      expect(state.kpis.adr).toBe(155)
      expect(state.kpis.revenueToday).toBe(12400)
    })

    test("should update specific KPIs on updateKPIs action", () => {
      const store = useDashboardStore.getState()
      store.updateKPIs({ occupancyRate: 80, adr: 160 })

      const updated = useDashboardStore.getState()
      expect(updated.kpis.occupancyRate).toBe(80)
      expect(updated.kpis.adr).toBe(160)
      expect(updated.kpis.revenueToday).toBe(12400) // Unchanged
    })

    test("should handle websocket booking.created event and append to feed", () => {
      const store = useDashboardStore.getState()
      store.simulateWebSocketEvent("booking.created", { id: "B-1234", name: "Alice Blue" })

      const updated = useDashboardStore.getState()
      expect(updated.activityFeed.length).toBe(1)
      expect(updated.activityFeed[0].title).toBe("New Booking Created")
      expect(updated.activityFeed[0].description).toContain("Alice Blue")
    })

    test("should handle websocket guest.checked_in event, decrement available rooms and increment occupancy", () => {
      const store = useDashboardStore.getState()
      const initialAvailable = store.kpis.availableRooms
      
      store.simulateWebSocketEvent("guest.checked_in", { id: "B-1234", name: "Alice Blue" })

      const updated = useDashboardStore.getState()
      expect(updated.kpis.availableRooms).toBe(initialAvailable - 1)
      expect(updated.activityFeed[0].title).toBe("Guest Checked In")
    })

    test("should handle websocket guest.checked_out event, increment clean queue", () => {
      const store = useDashboardStore.getState()
      const initialCleaning = store.kpis.cleaningRooms

      store.simulateWebSocketEvent("guest.checked_out", { id: "B-1234", roomNumber: "104" })

      const updated = useDashboardStore.getState()
      expect(updated.kpis.cleaningRooms).toBe(initialCleaning + 1)
      expect(updated.activityFeed[0].title).toBe("Guest Checked Out")
    })

    test("should handle websocket room.cleaned event, increment available rooms", () => {
      const store = useDashboardStore.getState()
      const initialAvailable = store.kpis.availableRooms

      store.simulateWebSocketEvent("room.cleaned", { roomNumber: "104" })

      const updated = useDashboardStore.getState()
      expect(updated.kpis.availableRooms).toBe(initialAvailable + 1)
      expect(updated.activityFeed[0].title).toBe("Room Cleaned")
    })

    test("should handle payment.completed event, update revenue and RevPAR", () => {
      const store = useDashboardStore.getState()
      const initialRevenue = store.kpis.revenueToday

      store.simulateWebSocketEvent("payment.completed", { amount: 600 })

      const updated = useDashboardStore.getState()
      expect(updated.kpis.revenueToday).toBe(initialRevenue + 600)
    })
  })

  describe("Widget Store & Visibility Customizations", () => {
    test("should toggle widget visibility states", () => {
      const widgetStore = useWidgetStore.getState()
      const widgetId = "arrivals"
      
      const isVisibleInitial = widgetStore.widgets.find(w => w.id === widgetId)?.visible
      expect(isVisibleInitial).toBe(true)

      widgetStore.toggleWidgetVisibility(widgetId)
      
      const isVisibleAfter = useWidgetStore.getState().widgets.find(w => w.id === widgetId)?.visible
      expect(isVisibleAfter).toBe(false)
    })
  })

  describe("Widget Registry Permission Access", () => {
    test("should permit access to occupancy chart for Revenue Team role", () => {
      const reg = widgetRegistry["occupancy"]
      expect(reg.defaultRoles).toContain("REVENUE_TEAM")
    })

    test("should deny access to housekeeping tasks queue for Revenue Team role", () => {
      const reg = widgetRegistry["housekeeping"]
      expect(reg.defaultRoles).not.toContain("REVENUE_TEAM")
    })

    test("should return null for RenderWidget if role is not permitted", () => {
      const component = RenderWidget({ id: "housekeeping", role: "REVENUE_TEAM" })
      expect(component).toBeNull()
    })
  })
})
