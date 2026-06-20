import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface AutomationSchedule {
  id: string
  name: string
  workflowId: string
  workflowName: string
  cronExpression: string
  isActive: boolean
  lastTriggered: string | null
  nextTriggered: string
}

interface ScheduleState {
  schedules: AutomationSchedule[]
  backupSchedules: AutomationSchedule[] | null

  // Actions
  addSchedule: (sch: AutomationSchedule) => void
  deleteSchedule: (id: string) => void
  toggleScheduleActive: (id: string) => void
  updateSchedule: (id: string, updates: Partial<AutomationSchedule>) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockSchedules: AutomationSchedule[] = [
  {
    id: "SCH-301",
    name: "Daily Night-Audit Report Compile",
    workflowId: "WF-101",
    workflowName: "Automated Check-in Task Assignment",
    cronExpression: "0 0 * * *", // Every midnight
    isActive: true,
    lastTriggered: "2026-06-14 00:00",
    nextTriggered: "2026-06-15 00:00"
  },
  {
    id: "SCH-302",
    name: "Hourly Housekeeping Tasks Dispatch",
    workflowId: "WF-102",
    workflowName: "Pre-Arrival Loyalty Welcome Email",
    cronExpression: "0 */1 * * *", // Every hour
    isActive: true,
    lastTriggered: "2026-06-14 10:00",
    nextTriggered: "2026-06-14 11:00"
  }
]

export const useScheduleStore = create<ScheduleState>()(
  persist(
    (set) => ({
      schedules: mockSchedules,
      backupSchedules: null,

      addSchedule: (sch) =>
        set((state) => ({ schedules: [sch, ...state.schedules] })),

      deleteSchedule: (id) =>
        set((state) => ({ schedules: state.schedules.filter((s) => s.id !== id) })),

      toggleScheduleActive: (id) =>
        set((state) => ({
          schedules: state.schedules.map((s) =>
            s.id === id ? { ...s, isActive: !s.isActive } : s
          )
        })),

      updateSchedule: (id, updates) =>
        set((state) => ({
          schedules: state.schedules.map((s) => (s.id === id ? { ...s, ...updates } : s))
        })),

      saveBackup: () => set((state) => ({ backupSchedules: [...state.schedules] })),
      rollback: () => set((state) => ({ schedules: state.backupSchedules || state.schedules, backupSchedules: null })),
      clearBackup: () => set({ backupSchedules: null })
    }),
    {
      name: "smartflexi-automation-schedules-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
