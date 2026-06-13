import { create } from "zustand"

interface AvailabilityState {
  currentDate: string // YYYY-MM-DD
  selectedRoomTypeId: string // 'ALL' or specific ID
  
  // Actions
  setCurrentDate: (date: string) => void
  setSelectedRoomTypeId: (id: string) => void
  navigatePrev: () => void
  navigateNext: () => void
  navigateToday: () => void
}

export const useAvailabilityStore = create<AvailabilityState>((set) => ({
  currentDate: "2026-06-13",
  selectedRoomTypeId: "ALL",

  setCurrentDate: (currentDate) => set({ currentDate }),
  setSelectedRoomTypeId: (selectedRoomTypeId) => set({ selectedRoomTypeId }),

  navigatePrev: () =>
    set((state) => {
      const d = new Date(state.currentDate)
      d.setDate(d.getDate() - 7) // Shift by a week
      return { currentDate: d.toISOString().split("T")[0] }
    }),

  navigateNext: () =>
    set((state) => {
      const d = new Date(state.currentDate)
      d.setDate(d.getDate() + 7) // Shift by a week
      return { currentDate: d.toISOString().split("T")[0] }
    }),

  navigateToday: () =>
    set({ currentDate: new Date().toISOString().split("T")[0] })
}))
