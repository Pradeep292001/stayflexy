import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

interface CalendarState {
  currentDate: string // YYYY-MM-DD
  viewMode: "day" | "week" | "month"
  selectedRoomType: string
  
  // Actions
  setCurrentDate: (date: string) => void
  setViewMode: (mode: "day" | "week" | "month") => void
  setSelectedRoomType: (roomType: string) => void
  navigateToday: () => void
  navigatePrev: () => void
  navigateNext: () => void
}

export const useCalendarStore = create<CalendarState>()(
  persist(
    (set, get) => ({
      currentDate: new Date().toISOString().split("T")[0],
      viewMode: "week",
      selectedRoomType: "ALL",

      setCurrentDate: (currentDate) => set({ currentDate }),
      setViewMode: (viewMode) => set({ viewMode }),
      setSelectedRoomType: (selectedRoomType) => set({ selectedRoomType }),
      
      navigateToday: () => set({ currentDate: new Date().toISOString().split("T")[0] }),
      
      navigatePrev: () => {
        const { currentDate, viewMode } = get()
        const date = new Date(currentDate)
        if (viewMode === "day") date.setDate(date.getDate() - 1)
        else if (viewMode === "week") date.setDate(date.getDate() - 7)
        else date.setMonth(date.getMonth() - 1)
        
        set({ currentDate: date.toISOString().split("T")[0] })
      },
      
      navigateNext: () => {
        const { currentDate, viewMode } = get()
        const date = new Date(currentDate)
        if (viewMode === "day") date.setDate(date.getDate() + 1)
        else if (viewMode === "week") date.setDate(date.getDate() + 7)
        else date.setMonth(date.getMonth() + 1)
        
        set({ currentDate: date.toISOString().split("T")[0] })
      }
    }),
    {
      name: "smartflexi-calendar-storage",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
)
