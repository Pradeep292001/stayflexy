import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface RoomInspection {
  id: string
  roomId: string
  roomNumber: string
  inspectorId: string
  inspectorName: string
  status: "passed" | "failed"
  notes: string
  issuesLogged: string[]
  inspectionDate: string
}

interface InspectionState {
  inspections: RoomInspection[]
  backupInspections: RoomInspection[] | null

  // Actions
  logInspection: (inspection: RoomInspection) => void
  deleteInspection: (id: string) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockInspections: RoomInspection[] = [
  {
    id: "INSP-1001",
    roomId: "R-101",
    roomNumber: "101",
    inspectorId: "ST-04",
    inspectorName: "Ellen Ripley (Supervisor)",
    status: "passed",
    notes: "Perfect turn clean, all amenities restocked.",
    issuesLogged: [],
    inspectionDate: "2026-06-13 11:30"
  },
  {
    id: "INSP-1002",
    roomId: "R-102",
    roomNumber: "102",
    inspectorId: "ST-04",
    inspectorName: "Ellen Ripley (Supervisor)",
    status: "failed",
    notes: "Dust on headboard and mirror is streaked.",
    issuesLogged: ["Dust on headboard", "Mirror streaked in bathroom"],
    inspectionDate: "2026-06-13 13:45"
  }
]

export const useInspectionStore = create<InspectionState>()(
  persist(
    (set) => ({
      inspections: mockInspections,
      backupInspections: null,

      logInspection: (inspection) =>
        set((state) => ({ inspections: [inspection, ...state.inspections] })),

      deleteInspection: (id) =>
        set((state) => ({
          inspections: state.inspections.filter((i) => i.id !== id)
        })),

      saveBackup: () => set((state) => ({ backupInspections: [...state.inspections] })),
      rollback: () => set((state) => ({ inspections: state.backupInspections || state.inspections, backupInspections: null })),
      clearBackup: () => set({ backupInspections: null })
    }),
    {
      name: "smartflexi-inspections-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
