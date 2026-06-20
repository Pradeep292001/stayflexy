import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export type RoomStatus = "available" | "occupied" | "dirty" | "cleaning" | "maintenance" | "blocked"

export interface RoomHistoryEntry {
  timestamp: string
  title: string
  desc: string
}

export interface Room {
  id: string
  number: string
  roomTypeId: string
  status: RoomStatus
  housekeeperId: string | null
  notes: string
  blockedReason: string | null
  blockedUntil: string | null
  history: RoomHistoryEntry[]
}

interface RoomState {
  rooms: Room[]
  backupRooms: Room[] | null // For optimistic rollback
  
  // Actions
  setRooms: (rooms: Room[]) => void
  addRoom: (room: Room) => void
  updateRoomStatus: (id: string, status: RoomStatus, notes?: string) => void
  assignHousekeeper: (id: string, housekeeperId: string | null) => void
  blockRoom: (id: string, reason: string, untilDate: string) => void
  unblockRoom: (id: string) => void
  deleteRoom: (id: string) => void
  
  // WebSocket event integration
  handleWSRoomEvent: (eventType: string, payload: any) => void
  
  // Rollback controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockRooms: Room[] = [
  {
    id: "R-101",
    number: "101",
    roomTypeId: "RT-DELUXE",
    status: "available",
    housekeeperId: null,
    notes: "Near elevator.",
    blockedReason: null,
    blockedUntil: null,
    history: [
      { timestamp: "2026-06-13 10:00", title: "Room Checked Out", desc: "Guest checked out. Status changed to dirty." },
      { timestamp: "2026-06-13 11:30", title: "Room Cleaned", desc: "Housekeeper completed cleaning checklist. Set to available." }
    ]
  },
  {
    id: "R-102",
    number: "102",
    roomTypeId: "RT-DELUXE",
    status: "dirty",
    housekeeperId: null,
    notes: "Requires deep clean.",
    blockedReason: null,
    blockedUntil: null,
    history: [
      { timestamp: "2026-06-13 12:00", title: "Guest Checked Out", desc: "Status changed to dirty." }
    ]
  },
  {
    id: "R-103",
    number: "103",
    roomTypeId: "RT-DOUBLE",
    status: "occupied",
    housekeeperId: null,
    notes: "Late check-out request.",
    blockedReason: null,
    blockedUntil: null,
    history: [
      { timestamp: "2026-06-12 14:00", title: "Guest Checked In", desc: "Assigned to Alice Smith." }
    ]
  },
  {
    id: "R-104",
    number: "104",
    roomTypeId: "RT-SINGLE",
    status: "maintenance",
    housekeeperId: null,
    notes: "Leaking AC unit.",
    blockedReason: null,
    blockedUntil: null,
    history: [
      { timestamp: "2026-06-13 09:00", title: "Maintenance Ticket Logged", desc: "Reported by housekeeping staff." }
    ]
  },
  {
    id: "R-105",
    number: "105",
    roomTypeId: "RT-SUITE",
    status: "blocked",
    housekeeperId: null,
    notes: "Reserved for owner stay.",
    blockedReason: "Owner Visit",
    blockedUntil: "2026-06-25",
    history: [
      { timestamp: "2026-06-13 08:30", title: "Room Blocked", desc: "Reason: Owner Visit until 2026-06-25." }
    ]
  }
]

export const useRoomStore = create<RoomState>()(
  persist(
    (set, get) => ({
      rooms: mockRooms,
      backupRooms: null,

      setRooms: (rooms) => set({ rooms }),

      addRoom: (room) => set((state) => ({ rooms: [...state.rooms, room] })),

      updateRoomStatus: (id, status, notes) =>
        set((state) => ({
          rooms: state.rooms.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status,
                  notes: notes !== undefined ? notes : r.notes,
                  history: [
                    {
                      timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
                      title: "Status Changed",
                      desc: `Room status modified to ${status}.`
                    },
                    ...r.history
                  ]
                }
              : r
          )
        })),

      assignHousekeeper: (id, housekeeperId) =>
        set((state) => ({
          rooms: state.rooms.map((r) =>
            r.id === id
              ? {
                  ...r,
                  housekeeperId,
                  status: housekeeperId ? "cleaning" : r.status,
                  history: [
                    {
                      timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
                      title: housekeeperId ? "Housekeeper Assigned" : "Housekeeper Unassigned",
                      desc: housekeeperId ? `Assigned to staff ID ${housekeeperId}.` : "Removed cleaning staff assignment."
                    },
                    ...r.history
                  ]
                }
              : r
          )
        })),

      blockRoom: (id, reason, untilDate) =>
        set((state) => ({
          rooms: state.rooms.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status: "blocked",
                  blockedReason: reason,
                  blockedUntil: untilDate,
                  history: [
                    {
                      timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
                      title: "Room Blocked",
                      desc: `Blocked for: ${reason} until ${untilDate}`
                    },
                    ...r.history
                  ]
                }
              : r
          )
        })),

      unblockRoom: (id) =>
        set((state) => ({
          rooms: state.rooms.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status: "available",
                  blockedReason: null,
                  blockedUntil: null,
                  history: [
                    {
                      timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
                      title: "Room Unblocked",
                      desc: "Room released back into active inventory."
                    },
                    ...r.history
                  ]
                }
              : r
          )
        })),

      deleteRoom: (id) =>
        set((state) => ({
          rooms: state.rooms.filter((r) => r.id !== id)
        })),

      handleWSRoomEvent: (eventType, payload) => {
        const rooms = get().rooms
        const exists = rooms.some((r) => r.id === payload.id)

        switch (eventType) {
          case "room.cleaned":
            if (exists) {
              get().updateRoomStatus(payload.id, "available", "Cleaned via WebSocket sync.")
            }
            break

          case "room.status.updated":
            if (exists) {
              get().updateRoomStatus(payload.id, payload.status, payload.notes || "Updated via WebSocket sync.")
            }
            break
        }
      },

      saveBackup: () => set((state) => ({ backupRooms: [...state.rooms] })),
      rollback: () => set((state) => ({ rooms: state.backupRooms || state.rooms, backupRooms: null })),
      clearBackup: () => set({ backupRooms: null })
    }),
    {
      name: "smartflexi-rooms-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
