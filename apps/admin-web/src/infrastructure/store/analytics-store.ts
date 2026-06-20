import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface KPIStats {
  occupancy: number
  adr: number
  revpar: number
  revenueToday: number
  revenueThisMonth: number
  bookingsToday: number
  cancellations: number
  averageStayLength: number
}

export interface RevenueTrendEntry {
  date: string
  revenue: number
  bookings: number
}

export interface OccupancyTrendEntry {
  date: string
  occupancy: number
}

export interface ChannelEntry {
  channel: string
  value: number
  revenue: number
}

interface AnalyticsState {
  kpis: KPIStats
  revenueTrend: RevenueTrendEntry[]
  occupancyTrend: OccupancyTrendEntry[]
  channelDistribution: ChannelEntry[]
  backupState: {
    kpis: KPIStats
    revenueTrend: RevenueTrendEntry[]
    occupancyTrend: OccupancyTrendEntry[]
    channelDistribution: ChannelEntry[]
  } | null

  // Actions
  updateKPIs: (updates: Partial<KPIStats>) => void
  handleWSAnalyticsEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockKPIs: KPIStats = {
  occupancy: 78,
  adr: 154,
  revpar: 120.12,
  revenueToday: 4890,
  revenueThisMonth: 145000,
  bookingsToday: 32,
  cancellations: 3,
  averageStayLength: 2.5
}

const mockRevenueTrend: RevenueTrendEntry[] = [
  { date: "Mon", revenue: 3500, bookings: 22 },
  { date: "Tue", revenue: 4200, bookings: 28 },
  { date: "Wed", revenue: 3800, bookings: 24 },
  { date: "Thu", revenue: 4900, bookings: 31 },
  { date: "Fri", revenue: 6500, bookings: 42 },
  { date: "Sat", revenue: 7200, bookings: 48 },
  { date: "Sun", revenue: 5800, bookings: 36 }
]

const mockOccupancyTrend: OccupancyTrendEntry[] = [
  { date: "Mon", occupancy: 70 },
  { date: "Tue", occupancy: 75 },
  { date: "Wed", occupancy: 72 },
  { date: "Thu", occupancy: 80 },
  { date: "Fri", occupancy: 88 },
  { date: "Sat", occupancy: 94 },
  { date: "Sun", occupancy: 85 }
]

const mockChannelDistribution: ChannelEntry[] = [
  { channel: "Direct Website", value: 45, revenue: 65250 },
  { channel: "Booking.com", value: 25, revenue: 36250 },
  { channel: "Expedia", value: 15, revenue: 21750 },
  { channel: "Airbnb", value: 10, revenue: 14500 },
  { channel: "Corporate", value: 5, revenue: 7250 }
]

export const useAnalyticsStore = create<AnalyticsState>()(
  persist(
    (set, get) => ({
      kpis: mockKPIs,
      revenueTrend: mockRevenueTrend,
      occupancyTrend: mockOccupancyTrend,
      channelDistribution: mockChannelDistribution,
      backupState: null,

      updateKPIs: (updates) =>
        set((state) => ({ kpis: { ...state.kpis, ...updates } })),

      handleWSAnalyticsEvent: (eventType, payload) => {
        switch (eventType) {
          case "analytics.updated":
            if (payload.kpis) {
              get().updateKPIs(payload.kpis)
            }
            if (payload.revenueTrend) {
              set({ revenueTrend: payload.revenueTrend })
            }
            if (payload.occupancyTrend) {
              set({ occupancyTrend: payload.occupancyTrend })
            }
            break

          case "booking.created":
            set((state) => {
              const currentDay = new Date().toLocaleDateString("en-US", { weekday: "short" })
              const updatedTrend = state.revenueTrend.map((entry) =>
                entry.date === currentDay
                  ? { ...entry, bookings: entry.bookings + 1, revenue: entry.revenue + (payload.totalAmount || 150) }
                  : entry
              )
              return {
                kpis: {
                  ...state.kpis,
                  bookingsToday: state.kpis.bookingsToday + 1,
                  revenueToday: state.kpis.revenueToday + (payload.totalAmount || 150)
                },
                revenueTrend: updatedTrend
              }
            })
            break

          case "booking.cancelled":
            set((state) => ({
              kpis: {
                ...state.kpis,
                cancellations: state.kpis.cancellations + 1
              }
            }))
            break

          case "payment.completed":
            set((state) => ({
              kpis: {
                ...state.kpis,
                revenueToday: state.kpis.revenueToday + (payload.amount || 0),
                revenueThisMonth: state.kpis.revenueThisMonth + (payload.amount || 0)
              }
            }))
            break
        }
      },

      saveBackup: () =>
        set((state) => ({
          backupState: {
            kpis: { ...state.kpis },
            revenueTrend: [...state.revenueTrend],
            occupancyTrend: [...state.occupancyTrend],
            channelDistribution: [...state.channelDistribution]
          }
        })),

      rollback: () =>
        set((state) => ({
          kpis: state.backupState?.kpis || state.kpis,
          revenueTrend: state.backupState?.revenueTrend || state.revenueTrend,
          occupancyTrend: state.backupState?.occupancyTrend || state.occupancyTrend,
          channelDistribution: state.backupState?.channelDistribution || state.channelDistribution,
          backupState: null
        })),

      clearBackup: () => set({ backupState: null })
    }),
    {
      name: "smartflexi-analytics-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
