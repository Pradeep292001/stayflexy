import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface MaintenanceTicket {
  id: string
  roomId: string
  roomNumber: string
  title: string
  description: string
  priority: "low" | "medium" | "high"
  status: "pending" | "in_progress" | "resolved"
  assignedStaff: string | null
  createdDate: string
  resolvedDate: string | null
}

interface MaintenanceState {
  tickets: MaintenanceTicket[]
  backupTickets: MaintenanceTicket[] | null

  // Actions
  createTicket: (ticket: MaintenanceTicket) => void
  updateTicketStatus: (id: string, status: "pending" | "in_progress" | "resolved", resolvedDate?: string | null) => void
  assignStaff: (id: string, staffName: string | null) => void
  deleteTicket: (id: string) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockTickets: MaintenanceTicket[] = [
  {
    id: "MNT-1001",
    roomId: "R-104",
    roomNumber: "104",
    title: "Leaking AC Unit",
    description: "Water dripping from the overhead air conditioning vents.",
    priority: "high",
    status: "in_progress",
    assignedStaff: "John Doe (Technician)",
    createdDate: "2026-06-13 09:00",
    resolvedDate: null
  },
  {
    id: "MNT-1002",
    roomId: "R-102",
    roomNumber: "102",
    title: "Loose Door Handle",
    description: "Entry door lever is loose and needs tightening.",
    priority: "low",
    status: "pending",
    assignedStaff: null,
    createdDate: "2026-06-13 12:15",
    resolvedDate: null
  }
]

export const useMaintenanceStore = create<MaintenanceState>()(
  persist(
    (set) => ({
      tickets: mockTickets,
      backupTickets: null,

      createTicket: (ticket) =>
        set((state) => ({ tickets: [ticket, ...state.tickets] })),

      updateTicketStatus: (id, status, resolvedDate) =>
        set((state) => ({
          tickets: state.tickets.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status,
                  resolvedDate: status === "resolved" ? (resolvedDate || new Date().toISOString().slice(0, 16).replace("T", " ")) : null
                }
              : t
          )
        })),

      assignStaff: (id, staffName) =>
        set((state) => ({
          tickets: state.tickets.map((t) =>
            t.id === id
              ? {
                  ...t,
                  assignedStaff: staffName,
                  status: staffName && t.status === "pending" ? "in_progress" : t.status
                }
              : t
          )
        })),

      deleteTicket: (id) =>
        set((state) => ({
          tickets: state.tickets.filter((t) => t.id !== id)
        })),

      saveBackup: () => set((state) => ({ backupTickets: [...state.tickets] })),
      rollback: () => set((state) => ({ tickets: state.backupTickets || state.tickets, backupTickets: null })),
      clearBackup: () => set({ backupTickets: null })
    }),
    {
      name: "smartflexi-maintenance-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
