import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface OTAReservation {
  id: string // local reservation ID or channel reservation ID
  channelId: string // e.g. AC-101
  providerName: string // e.g. Booking.com
  guestName: string
  roomTypeName: string
  checkInDate: string
  checkOutDate: string
  totalAmount: number
  status: "imported" | "failed" | "duplicate"
  errorMessage?: string
}

interface ReservationState {
  reservations: OTAReservation[]
  backupReservations: OTAReservation[] | null

  // Actions
  importReservation: (res: OTAReservation) => void
  updateReservationStatus: (id: string, status: OTAReservation["status"], error?: string) => void
  handleWSReservationEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockOTAReservations: OTAReservation[] = [
  { id: "RES-OTA-001", channelId: "AC-101", providerName: "Booking.com", guestName: "Sarah Connor", roomTypeName: "Standard Queen", checkInDate: "2026-06-15", checkOutDate: "2026-06-17", totalAmount: 345, status: "imported" },
  { id: "RES-OTA-002", channelId: "AC-101", providerName: "Booking.com", guestName: "John Connor", roomTypeName: "Deluxe Suite", checkInDate: "2026-06-16", checkOutDate: "2026-06-20", totalAmount: 780, status: "duplicate", errorMessage: "Room 102 allotment conflict reported. Double occupancy check fail." },
  { id: "RES-OTA-003", channelId: "AC-102", providerName: "Expedia", guestName: "Ellen Ripley", roomTypeName: "Presidential Suite", checkInDate: "2026-06-18", checkOutDate: "2026-06-22", totalAmount: 1400, status: "failed", errorMessage: "API connection drop during card verification checkout sync." }
]

export const useReservationStore = create<ReservationState>()(
  persist(
    (set, get) => ({
      reservations: mockOTAReservations,
      backupReservations: null,

      importReservation: (res) =>
        set((state) => ({ reservations: [res, ...state.reservations] })),

      updateReservationStatus: (id, status, errorMessage) =>
        set((state) => ({
          reservations: state.reservations.map((res) =>
            res.id === id ? { ...res, status, errorMessage } : res
          )
        })),

      handleWSReservationEvent: (eventType, payload) => {
        const reservations = get().reservations

        if (eventType === "booking.created") {
          // Check if payload has channel details (denoting OTA booking origin)
          if (payload.isOTA) {
            const exists = reservations.some((r) => r.id === payload.id)
            if (!exists) {
              const newRes: OTAReservation = {
                id: payload.id,
                channelId: payload.channelId || "AC-GENERIC",
                providerName: payload.providerName || "OTA Channel",
                guestName: payload.guestName || "OTA Guest",
                roomTypeName: payload.roomTypeName || "Standard Room",
                checkInDate: payload.checkInDate || new Date().toISOString().slice(0, 10),
                checkOutDate: payload.checkOutDate || new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
                totalAmount: payload.totalAmount || 0,
                status: payload.status || "imported",
                errorMessage: payload.errorMessage
              }
              set({ reservations: [newRes, ...reservations] })
            }
          }
        }
      },

      saveBackup: () => set((state) => ({ backupReservations: [...state.reservations] })),
      rollback: () => set((state) => ({ reservations: state.backupReservations || state.reservations, backupReservations: null })),
      clearBackup: () => set({ backupReservations: null })
    }),
    {
      name: "smartflexi-ota-reservations-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
