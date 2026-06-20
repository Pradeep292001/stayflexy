import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

interface NavigationState {
  isSidebarOpen: boolean
  toggleSidebar: () => void
  setSidebarOpen: (isOpen: boolean) => void
}

export const useNavigationStore = create<NavigationState>()(
  persist(
    (set) => ({
      isSidebarOpen: true,
      toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
      setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),
    }),
    {
      name: "smartflexi-navigation-storage",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
)
