import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface CompetitorRate {
  hotelName: string
  standardRate: number
  deluxeRate: number
  suiteRate: number
}

export interface PriceRecommendation {
  id: string
  roomTypeId: string
  roomTypeName: string
  currentRate: number
  recommendedRate: number
  reason: string
  confidenceScore: number
  applied: boolean
}

export interface PriceHistoryEntry {
  id: string
  roomTypeId: string
  roomTypeName: string
  oldRate: number
  newRate: number
  updatedBy: string
  timestamp: string
}

interface RevenueState {
  competitorRates: CompetitorRate[]
  recommendations: PriceRecommendation[]
  pricingHistory: PriceHistoryEntry[]
  backupState: {
    competitorRates: CompetitorRate[]
    recommendations: PriceRecommendation[]
    pricingHistory: PriceHistoryEntry[]
  } | null

  // Actions
  applyRecommendation: (id: string) => void
  dismissRecommendation: (id: string) => void
  addPriceHistory: (entry: PriceHistoryEntry) => void
  handleWSPricingEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockCompetitorRates: CompetitorRate[] = [
  { hotelName: "Grand Plaza Hotel", standardRate: 165, deluxeRate: 220, suiteRate: 380 },
  { hotelName: "Urban Retreat Inn", standardRate: 140, deluxeRate: 190, suiteRate: 310 },
  { hotelName: "Apex Boutique Stay", standardRate: 175, deluxeRate: 245, suiteRate: 410 }
]

const mockRecommendations: PriceRecommendation[] = [
  {
    id: "REC-901",
    roomTypeId: "RT-DELUXE",
    roomTypeName: "Deluxe Suite",
    currentRate: 170,
    recommendedRate: 195,
    reason: "Competitor rates up 12% and weekend occupancy forecasted at 94%.",
    confidenceScore: 92,
    applied: false
  },
  {
    id: "REC-902",
    roomTypeId: "RT-DOUBLE",
    roomTypeName: "Double Room",
    currentRate: 120,
    recommendedRate: 135,
    reason: "Concert event registered within 1 mile; dynamic price adjustments recommended.",
    confidenceScore: 87,
    applied: false
  },
  {
    id: "REC-903",
    roomTypeId: "RT-SUITE",
    roomTypeName: "Executive Suite",
    currentRate: 300,
    recommendedRate: 280,
    reason: "Weekday suite demand dropping; slight rate reduction to trigger occupancy.",
    confidenceScore: 78,
    applied: false
  }
]

const mockPricingHistory: PriceHistoryEntry[] = [
  {
    id: "HPR-4001",
    roomTypeId: "RT-DELUXE",
    roomTypeName: "Deluxe Suite",
    oldRate: 160,
    newRate: 170,
    updatedBy: "System AI Optimizer",
    timestamp: "2026-06-13 14:30"
  },
  {
    id: "HPR-4002",
    roomTypeId: "RT-SINGLE",
    roomTypeName: "Single Room",
    oldRate: 95,
    newRate: 90,
    updatedBy: "Revenue Manager",
    timestamp: "2026-06-13 11:15"
  }
]

export const useRevenueStore = create<RevenueState>()(
  persist(
    (set, get) => ({
      competitorRates: mockCompetitorRates,
      recommendations: mockRecommendations,
      pricingHistory: mockPricingHistory,
      backupState: null,

      applyRecommendation: (id) =>
        set((state) => {
          const rec = state.recommendations.find((r) => r.id === id)
          if (!rec) return {}

          // Apply recommendation and log history entry
          const updatedRecs = state.recommendations.map((r) =>
            r.id === id ? { ...r, applied: true } : r
          )
          const newEntry: PriceHistoryEntry = {
            id: `HPR-${Math.floor(5000 + Math.random() * 4999)}`,
            roomTypeId: rec.roomTypeId,
            roomTypeName: rec.roomTypeName,
            oldRate: rec.currentRate,
            newRate: rec.recommendedRate,
            updatedBy: "Revenue Manager (Applied Recommendation)",
            timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
          }

          return {
            recommendations: updatedRecs,
            pricingHistory: [newEntry, ...state.pricingHistory]
          }
        }),

      dismissRecommendation: (id) =>
        set((state) => ({
          recommendations: state.recommendations.filter((r) => r.id !== id)
        })),

      addPriceHistory: (entry) =>
        set((state) => ({
          pricingHistory: [entry, ...state.pricingHistory]
        })),

      handleWSPricingEvent: (eventType, payload) => {
        if (eventType === "pricing.updated") {
          const store = get()
          const exists = store.recommendations.some((r) => r.id === payload.id)
          if (!exists && payload.roomTypeId) {
            const newRec: PriceRecommendation = {
              id: payload.id || `REC-${Math.floor(1000 + Math.random() * 9000)}`,
              roomTypeId: payload.roomTypeId,
              roomTypeName: payload.roomTypeName || "Standard Room",
              currentRate: payload.currentRate || 100,
              recommendedRate: payload.recommendedRate || 115,
              reason: payload.reason || "Dynamic market demand adjustment.",
              confidenceScore: payload.confidenceScore || 85,
              applied: false
            }
            set({ recommendations: [newRec, ...store.recommendations] })
          }
        }
      },

      saveBackup: () =>
        set((state) => ({
          backupState: {
            competitorRates: [...state.competitorRates],
            recommendations: [...state.recommendations],
            pricingHistory: [...state.pricingHistory]
          }
        })),

      rollback: () =>
        set((state) => ({
          competitorRates: state.backupState?.competitorRates || state.competitorRates,
          recommendations: state.backupState?.recommendations || state.recommendations,
          pricingHistory: state.backupState?.pricingHistory || state.pricingHistory,
          backupState: null
        })),

      clearBackup: () => set({ backupState: null })
    }),
    {
      name: "smartflexi-revenue-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
