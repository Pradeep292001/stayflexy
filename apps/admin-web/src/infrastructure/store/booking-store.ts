import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface Booking {
  id: string
  guestName: string
  email: string
  phone: string
  roomNumber: string
  roomType: string
  checkIn: string
  checkOut: string
  status: "CONFIRMED" | "CHECKED_IN" | "CHECKED_OUT" | "CANCELLED"
  paymentStatus: "PAID" | "PARTIAL" | "UNPAID"
  source: "OTA" | "WALK_IN" | "DIRECT" | "OTHER"
  totalAmount: number
  notes: string
  activityLog: { title: string; timestamp: string; desc: string }[]
}

interface BookingState {
  bookings: Booking[]
  backupBookings: Booking[] | null // For optimistic rollback
  
  // Actions
  setBookings: (bookings: Booking[]) => void
  addBooking: (booking: Booking) => void
  updateBooking: (id: string, updates: Partial<Booking>) => void
  cancelBooking: (id: string) => void
  checkInBooking: (id: string, roomNumber: string) => void
  checkOutBooking: (id: string) => void
  deleteBooking: (id: string) => void
  
  // WebSocket updates
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handleWSBookingEvent: (eventType: string, payload: any) => void
  
  // Optimistic rollback controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockBookings: Booking[] = [
  {
    id: "B-1001",
    guestName: "Alice Smith",
    email: "alice@example.com",
    phone: "+1 555-0199",
    roomNumber: "101",
    roomType: "Deluxe Suite",
    checkIn: "2026-06-13",
    checkOut: "2026-06-15",
    status: "CHECKED_IN",
    paymentStatus: "PAID",
    source: "DIRECT",
    totalAmount: 340,
    notes: "Requires high floor.",
    activityLog: [
      { title: "Booking Created", timestamp: "2026-06-10 14:32", desc: "Reservation confirmed via website." },
      { title: "Checked In", timestamp: "2026-06-13 11:20", desc: "Room 101 keys dispatched." }
    ]
  },
  {
    id: "B-1002",
    guestName: "Bruce Wayne",
    email: "bruce@waynecorp.com",
    phone: "+1 555-0007",
    roomNumber: "305",
    roomType: "Presidential Loft",
    checkIn: "2026-06-14",
    checkOut: "2026-06-20",
    status: "CONFIRMED",
    paymentStatus: "PARTIAL",
    source: "OTA",
    totalAmount: 1800,
    notes: "Prefers absolute privacy.",
    activityLog: [
      { title: "Booking Created", timestamp: "2026-06-11 09:15", desc: "Deposit paid ($500.00)." }
    ]
  },
  {
    id: "B-1003",
    guestName: "Clark Kent",
    email: "clark.kent@dailyplanet.com",
    phone: "+1 555-0144",
    roomNumber: "402",
    roomType: "Double Room",
    checkIn: "2026-06-12",
    checkOut: "2026-06-14",
    status: "CONFIRMED",
    paymentStatus: "UNPAID",
    source: "OTA",
    totalAmount: 240,
    notes: "Arriving late evening.",
    activityLog: [
      { title: "Booking Created", timestamp: "2026-06-12 16:45", desc: "Confirmed without deposit." }
    ]
  },
  {
    id: "B-1004",
    guestName: "Diana Prince",
    email: "diana@museum.org",
    phone: "+1 555-0188",
    roomNumber: "204",
    roomType: "Executive Room",
    checkIn: "2026-06-13",
    checkOut: "2026-06-14",
    status: "CHECKED_IN",
    paymentStatus: "PAID",
    source: "WALK_IN",
    totalAmount: 220,
    notes: "VIP guest.",
    activityLog: [
      { title: "Booking Created", timestamp: "2026-06-09 11:20", desc: "Full pre-payment received." },
      { title: "Checked In", timestamp: "2026-06-13 14:02", desc: "Room 204 keys dispatched." }
    ]
  }
]

export const useBookingStore = create<BookingState>()(
  persist(
    (set, get) => ({
      bookings: mockBookings,
      backupBookings: null,

      setBookings: (bookings) => set({ bookings }),
      
      addBooking: (booking) =>
        set((state) => ({
          bookings: [booking, ...state.bookings]
        })),

      updateBooking: (id, updates) =>
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === id
              ? {
                  ...b,
                  ...updates,
                  activityLog: [
                    {
                      title: "Booking Updated",
                      timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
                      desc: `Fields modified: ${Object.keys(updates).join(", ")}`
                    },
                    ...b.activityLog
                  ]
                }
              : b
          )
        })),

      cancelBooking: (id) =>
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status: "CANCELLED",
                  activityLog: [
                    {
                      title: "Booking Cancelled",
                      timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
                      desc: "Reservation cancelled."
                    },
                    ...b.activityLog
                  ]
                }
              : b
          )
        })),

      checkInBooking: (id, roomNumber) =>
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status: "CHECKED_IN",
                  roomNumber,
                  activityLog: [
                    {
                      title: "Checked In",
                      timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
                      desc: `Guest checked into Room ${roomNumber}.`
                    },
                    ...b.activityLog
                  ]
                }
              : b
          )
        })),

      checkOutBooking: (id) =>
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status: "CHECKED_OUT",
                  paymentStatus: "PAID", // Assume fully paid on check-out
                  activityLog: [
                    {
                      title: "Checked Out",
                      timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
                      desc: "Guest checked out. Folio settled."
                    },
                    ...b.activityLog
                  ]
                }
              : b
          )
        })),

      deleteBooking: (id) =>
        set((state) => ({
          bookings: state.bookings.filter((b) => b.id !== id)
        })),

      handleWSBookingEvent: (eventType, payload) => {
        const bookings = get().bookings
        const exists = bookings.some((b) => b.id === payload.id)

        switch (eventType) {
          case "booking.created":
            if (!exists) {
              const newB: Booking = {
                id: payload.id,
                guestName: payload.guestName || "Guest",
                email: payload.email || "guest@example.com",
                phone: payload.phone || "N/A",
                roomNumber: payload.roomNumber || "N/A",
                roomType: payload.roomType || "Standard Room",
                checkIn: payload.checkIn || new Date().toISOString().split("T")[0],
                checkOut: payload.checkOut || new Date().toISOString().split("T")[0],
                status: "CONFIRMED",
                paymentStatus: payload.paymentStatus || "UNPAID",
                source: payload.source || "DIRECT",
                totalAmount: payload.totalAmount || 150,
                notes: payload.notes || "",
                activityLog: [{ title: "Booking Created", timestamp: new Date().toISOString().slice(0,16).replace("T", " "), desc: "Created via WebSocket sync." }]
              }
              set({ bookings: [newB, ...bookings] })
            }
            break

          case "booking.checked_in":
            if (exists) {
              get().checkInBooking(payload.id, payload.roomNumber || "101")
            }
            break

          case "booking.checked_out":
            if (exists) {
              get().checkOutBooking(payload.id)
            }
            break

          case "booking.cancelled":
            if (exists) {
              get().cancelBooking(payload.id)
            }
            break
        }
      },

      saveBackup: () => set((state) => ({ backupBookings: [...state.bookings] })),
      rollback: () => set((state) => ({ bookings: state.backupBookings || state.bookings, backupBookings: null })),
      clearBackup: () => set({ backupBookings: null })
    }),
    {
      name: "smartflexi-bookings-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
)
