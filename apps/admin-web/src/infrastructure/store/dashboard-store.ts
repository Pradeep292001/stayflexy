import { create } from "zustand"

export interface ActivityFeedItem {
  id: string
  type: "booking.created" | "booking.cancelled" | "payment.completed" | "room.cleaned" | "guest.checked_in" | "guest.checked_out"
  title: string
  description: string
  timestamp: string
}

export interface KPIState {
  occupancyRate: number
  adr: number
  revpar: number
  revenueToday: number
  checkInsCount: number
  checkOutsCount: number
  availableRooms: number
  cleaningRooms: number
}

interface DashboardState {
  kpis: KPIState
  activityFeed: ActivityFeedItem[]
  occupancyTrend: { date: string; occupancy: number }[]
  revenueTrend: { date: string; revenue: number }[]
  bookingTrend: { date: string; bookings: number }[]
  isLoading: boolean

  // Actions
  setLoading: (loading: boolean) => void
  updateKPIs: (updater: Partial<KPIState>) => void
  addActivity: (item: Omit<ActivityFeedItem, "id" | "timestamp">) => void
  setTrendData: (trends: {
    occupancy?: { date: string; occupancy: number }[]
    revenue?: { date: string; revenue: number }[]
    booking?: { date: string; bookings: number }[]
  }) => void
  simulateWebSocketEvent: (eventType: string, payload: any) => void
}

const initialKPIs: KPIState = {
  occupancyRate: 74,
  adr: 155,
  revpar: 114.7,
  revenueToday: 12400,
  checkInsCount: 14,
  checkOutsCount: 8,
  availableRooms: 26,
  cleaningRooms: 4
}

const initialActivities: ActivityFeedItem[] = [
  { id: "act-1", type: "booking.created", title: "New Booking Created", description: "Booking B-9981 for Jane Doe ($340.00)", timestamp: "10 mins ago" },
  { id: "act-2", type: "payment.completed", title: "Folio Invoice Settled", description: "Payment of $450.00 processed for Room 204", timestamp: "25 mins ago" },
  { id: "act-3", type: "room.cleaned", title: "Room Checked & Cleaned", description: "Room 101 marked clean by Housekeeping staff", timestamp: "45 mins ago" },
  { id: "act-4", type: "guest.checked_in", title: "Guest Checked In", description: "John Smith checked in to Deluxe Room 302", timestamp: "1 hour ago" }
]

const initialOccupancyTrend = [
  { date: "Mon", occupancy: 68 },
  { date: "Tue", occupancy: 70 },
  { date: "Wed", occupancy: 72 },
  { date: "Thu", occupancy: 74 },
  { date: "Fri", occupancy: 82 },
  { date: "Sat", occupancy: 88 },
  { date: "Sun", occupancy: 78 }
]

const initialRevenueTrend = [
  { date: "Mon", revenue: 9800 },
  { date: "Tue", revenue: 10200 },
  { date: "Wed", revenue: 11000 },
  { date: "Thu", revenue: 12400 },
  { date: "Fri", revenue: 14500 },
  { date: "Sat", revenue: 16800 },
  { date: "Sun", revenue: 13200 }
]

const initialBookingTrend = [
  { date: "Mon", bookings: 12 },
  { date: "Tue", bookings: 14 },
  { date: "Wed", bookings: 18 },
  { date: "Thu", bookings: 22 },
  { date: "Fri", bookings: 31 },
  { date: "Sat", bookings: 25 },
  { date: "Sun", bookings: 15 }
]

export const useDashboardStore = create<DashboardState>((set) => ({
  kpis: initialKPIs,
  activityFeed: initialActivities,
  occupancyTrend: initialOccupancyTrend,
  revenueTrend: initialRevenueTrend,
  bookingTrend: initialBookingTrend,
  isLoading: false,

  setLoading: (isLoading) => set({ isLoading }),

  updateKPIs: (updater) =>
    set((state) => ({
      kpis: { ...state.kpis, ...updater }
    })),

  addActivity: (item) =>
    set((state) => ({
      activityFeed: [
        {
          id: Math.random().toString(36).substring(7),
          timestamp: "Just now",
          ...item
        },
        ...state.activityFeed.slice(0, 49) // Keep last 50
      ]
    })),

  setTrendData: (trends) =>
    set((state) => ({
      occupancyTrend: trends.occupancy || state.occupancyTrend,
      revenueTrend: trends.revenue || state.revenueTrend,
      bookingTrend: trends.booking || state.bookingTrend
    })),

  simulateWebSocketEvent: (eventType, payload) => {
    set((state) => {
      const updatedKPIs = { ...state.kpis }
      let feedTitle = "System Log"
      let feedDesc = JSON.stringify(payload)
      let typeCode: ActivityFeedItem["type"] = "booking.created"

      switch (eventType) {
        case "booking.created":
          feedTitle = "New Booking Created"
          feedDesc = `Booking ${payload.id || ""} created for ${payload.name || "Guest"}`
          typeCode = "booking.created"
          break

        case "booking.cancelled":
          feedTitle = "Booking Cancelled"
          feedDesc = `Booking ${payload.id || ""} has been cancelled`
          typeCode = "booking.cancelled"
          break

        case "booking.checked_in":
        case "guest.checked_in":
          updatedKPIs.checkInsCount = (updatedKPIs.checkInsCount || 0) + 1
          updatedKPIs.availableRooms = Math.max(0, updatedKPIs.availableRooms - 1)
          updatedKPIs.occupancyRate = Math.min(100, Math.round(((initialKPIs.occupancyRate * 50 + 1) / 50))) // Incremental
          feedTitle = "Guest Checked In"
          feedDesc = `Guest checking in to booking ${payload.id || ""}`
          typeCode = "guest.checked_in"
          break

        case "booking.checked_out":
        case "guest.checked_out":
          updatedKPIs.checkOutsCount = (updatedKPIs.checkOutsCount || 0) + 1
          updatedKPIs.cleaningRooms = updatedKPIs.cleaningRooms + 1
          feedTitle = "Guest Checked Out"
          feedDesc = `Guest checked out of booking ${payload.id || ""}`
          typeCode = "guest.checked_out"
          break

        case "room.cleaned":
          updatedKPIs.cleaningRooms = Math.max(0, updatedKPIs.cleaningRooms - 1)
          updatedKPIs.availableRooms = updatedKPIs.availableRooms + 1
          feedTitle = "Room Cleaned"
          feedDesc = `Room ${payload.roomNumber || ""} was inspected and marked CLEAN`
          typeCode = "room.cleaned"
          break

        case "payment.completed":
          const amount = payload.amount || 150
          updatedKPIs.revenueToday = updatedKPIs.revenueToday + amount
          updatedKPIs.revpar = Math.round((updatedKPIs.revenueToday / 50) * 10) / 10
          feedTitle = "Payment Processed"
          feedDesc = `Payment receipt of $${amount.toFixed(2)} completed successfully`
          typeCode = "payment.completed"
          break

        case "occupancy.updated":
          if (payload.occupancy !== undefined) {
            updatedKPIs.occupancyRate = payload.occupancy
          }
          break
      }

      return {
        kpis: updatedKPIs,
        activityFeed: [
          {
            id: Math.random().toString(36).substring(7),
            type: typeCode,
            title: feedTitle,
            description: feedDesc,
            timestamp: "Just now"
          },
          ...state.activityFeed.slice(0, 49)
        ]
      }
    })
  }
}))
