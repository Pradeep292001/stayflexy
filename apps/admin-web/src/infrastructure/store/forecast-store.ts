import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface ForecastEntry {
  date: string
  predictedRevenue: number
  predictedOccupancy: number
  predictedBookings: number
  confidenceInterval: { min: number; max: number }
}

interface ForecastState {
  forecasts: ForecastEntry[]
  backupForecasts: ForecastEntry[] | null

  // Actions
  updateForecasts: (data: ForecastEntry[]) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockForecasts: ForecastEntry[] = [
  { date: "Jun 15", predictedRevenue: 5200, predictedOccupancy: 82, predictedBookings: 35, confidenceInterval: { min: 78, max: 86 } },
  { date: "Jun 16", predictedRevenue: 4800, predictedOccupancy: 78, predictedBookings: 30, confidenceInterval: { min: 73, max: 83 } },
  { date: "Jun 17", predictedRevenue: 5400, predictedOccupancy: 85, predictedBookings: 38, confidenceInterval: { min: 80, max: 90 } },
  { date: "Jun 18", predictedRevenue: 6100, predictedOccupancy: 88, predictedBookings: 40, confidenceInterval: { min: 84, max: 92 } },
  { date: "Jun 19", predictedRevenue: 7800, predictedOccupancy: 95, predictedBookings: 52, confidenceInterval: { min: 92, max: 98 } },
  { date: "Jun 20", predictedRevenue: 8500, predictedOccupancy: 98, predictedBookings: 58, confidenceInterval: { min: 95, max: 100 } },
  { date: "Jun 21", predictedRevenue: 6400, predictedOccupancy: 86, predictedBookings: 42, confidenceInterval: { min: 81, max: 91 } }
]

export const useForecastStore = create<ForecastState>()(
  persist(
    (set) => ({
      forecasts: mockForecasts,
      backupForecasts: null,

      updateForecasts: (forecasts) => set({ forecasts }),

      saveBackup: () => set((state) => ({ backupForecasts: [...state.forecasts] })),
      rollback: () => set((state) => ({ forecasts: state.backupForecasts || state.forecasts, backupForecasts: null })),
      clearBackup: () => set({ backupForecasts: null })
    }),
    {
      name: "smartflexi-forecast-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
