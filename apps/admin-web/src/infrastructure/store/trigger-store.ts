import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface AutomationTrigger {
  id: string
  eventCode: string // e.g. booking.created
  name: string
  description: string
  isActive: boolean
  usageCount: number
}

interface TriggerState {
  triggers: AutomationTrigger[]
  backupTriggers: AutomationTrigger[] | null

  // Actions
  toggleTrigger: (id: string) => void
  incrementUsage: (eventCode: string) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockTriggers: AutomationTrigger[] = [
  { id: "TR-201", eventCode: "booking.created", name: "Booking Created", description: "Fires immediately upon new reservation entries.", isActive: true, usageCount: 45 },
  { id: "TR-202", eventCode: "booking.checked_in", name: "Booking Checked In", description: "Fires when front-desk keys are assigned and guests check-in.", isActive: true, usageCount: 28 },
  { id: "TR-203", eventCode: "booking.checked_out", name: "Booking Checked Out", description: "Fires when folios are cleared and keys returned.", isActive: true, usageCount: 15 },
  { id: "TR-204", eventCode: "payment.completed", name: "Payment Completed", description: "Fires upon successful lodging card or cash checkout charges.", isActive: true, usageCount: 62 },
  { id: "TR-205", eventCode: "room.cleaned", name: "Room Cleaned", description: "Fires when housekeeper flags inspection clean status.", isActive: false, usageCount: 0 },
  { id: "TR-206", eventCode: "inventory.updated", name: "Inventory Updated", description: "Fires when allotment rates are adjusted in pricing consoles.", isActive: true, usageCount: 19 }
]

export const useTriggerStore = create<TriggerState>()(
  persist(
    (set) => ({
      triggers: mockTriggers,
      backupTriggers: null,

      toggleTrigger: (id) =>
        set((state) => ({
          triggers: state.triggers.map((t) => (t.id === id ? { ...t, isActive: !t.isActive } : t))
        })),

      incrementUsage: (eventCode) =>
        set((state) => ({
          triggers: state.triggers.map((t) =>
            t.eventCode === eventCode ? { ...t, usageCount: t.usageCount + 1 } : t
          )
        })),

      saveBackup: () => set((state) => ({ backupTriggers: [...state.triggers] })),
      rollback: () => set((state) => ({ triggers: state.backupTriggers || state.triggers, backupTriggers: null })),
      clearBackup: () => set({ backupTriggers: null })
    }),
    {
      name: "smartflexi-automation-triggers-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
