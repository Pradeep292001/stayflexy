import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface Workspace {
  id: string
  name: string
  description: string
}

interface WorkspaceState {
  workspaces: Workspace[]
  activeWorkspaceId: string | null
  setActiveWorkspaceId: (id: string | null) => void
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      workspaces: [
        { id: "ws-pms", name: "Property Management (PMS)", description: "Core property ops, front desk & bookings" },
        { id: "ws-revenue", name: "Revenue Management", description: "Pricing engine, strategy & surges" },
        { id: "ws-pos", name: "Point of Sale (POS)", description: "Restaurants, bars, retail billing" },
        { id: "ws-housekeeping", name: "Housekeeping Queue", description: "Cleanliness status & inspection queue" }
      ],
      activeWorkspaceId: "ws-pms",

      setActiveWorkspaceId: (id) => set({ activeWorkspaceId: id }),
    }),
    {
      name: "smartflexi-workspace-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
)
