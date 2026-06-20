import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface HousekeepingStaff {
  id: string
  name: string
  role: "housekeeper" | "supervisor"
  status: "active" | "off_duty" | "on_break"
  shift: "morning" | "afternoon" | "night"
  weeklyHours: number
}

interface AssignmentState {
  staff: HousekeepingStaff[]
  backupStaff: HousekeepingStaff[] | null

  // Actions
  addStaff: (member: HousekeepingStaff) => void
  updateStaffStatus: (id: string, status: HousekeepingStaff["status"]) => void
  updateStaffShift: (id: string, shift: HousekeepingStaff["shift"]) => void
  deleteStaff: (id: string) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockStaff: HousekeepingStaff[] = [
  { id: "ST-01", name: "David Miller", role: "housekeeper", status: "active", shift: "morning", weeklyHours: 36 },
  { id: "ST-02", name: "Sarah Connor", role: "housekeeper", status: "active", shift: "afternoon", weeklyHours: 40 },
  { id: "ST-03", name: "Marcus Wright", role: "housekeeper", status: "on_break", shift: "morning", weeklyHours: 24 },
  { id: "ST-04", name: "Ellen Ripley", role: "supervisor", status: "active", shift: "morning", weeklyHours: 40 },
  { id: "ST-05", name: "John Connor", role: "supervisor", status: "off_duty", shift: "night", weeklyHours: 32 }
]

export const useAssignmentStore = create<AssignmentState>()(
  persist(
    (set) => ({
      staff: mockStaff,
      backupStaff: null,

      addStaff: (member) =>
        set((state) => ({ staff: [...state.staff, member] })),

      updateStaffStatus: (id, status) =>
        set((state) => ({
          staff: state.staff.map((s) => (s.id === id ? { ...s, status } : s))
        })),

      updateStaffShift: (id, shift) =>
        set((state) => ({
          staff: state.staff.map((s) => (s.id === id ? { ...s, shift } : s))
        })),

      deleteStaff: (id) =>
        set((state) => ({
          staff: state.staff.filter((s) => s.id !== id)
        })),

      saveBackup: () => set((state) => ({ backupStaff: [...state.staff] })),
      rollback: () => set((state) => ({ staff: state.backupStaff || state.staff, backupStaff: null })),
      clearBackup: () => set({ backupStaff: null })
    }),
    {
      name: "smartflexi-assignments-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
