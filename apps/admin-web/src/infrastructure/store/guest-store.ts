import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface GuestStay {
  id: string
  roomNumber: string
  checkIn: string
  checkOut: string
  amount: number
  status: string
}

export interface Guest {
  id: string
  name: string
  email: string
  phone: string
  nationality: string
  documentType: "Passport" | "ID Card" | "Driver License"
  documentNumber: string
  address: string
  loyaltyTier: "GOLD" | "SILVER" | "BRONZE" | "NONE"
  visitFrequency: number
  isVip: boolean
  isActive: boolean
  preferences: string[]
  tags: string[]
  notes: string
  stayHistory: GuestStay[]
}

interface GuestState {
  guests: Guest[]
  backupGuests: Guest[] | null

  // Actions
  setGuests: (guests: Guest[]) => void
  addGuest: (guest: Guest) => void
  updateGuest: (id: string, updates: Partial<Guest>) => void
  deleteGuest: (id: string) => void
  incrementVisit: (id: string) => void

  // WebSocket event integration
  handleWSGuestEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockGuests: Guest[] = [
  {
    id: "G-5001",
    name: "Alice Smith",
    email: "alice@example.com",
    phone: "+1 555-0199",
    nationality: "USA",
    documentType: "Passport",
    documentNumber: "US9876543",
    address: "123 Maple Street, New York, NY",
    loyaltyTier: "GOLD",
    visitFrequency: 4,
    isVip: true,
    isActive: true,
    preferences: ["High Floor", "Feather Pillows", "Quiet Room"],
    tags: ["Regular", "High Spender"],
    notes: "Very polite guest. Prefers morning newspaper.",
    stayHistory: [
      { id: "B-1001", roomNumber: "101", checkIn: "2026-06-13", checkOut: "2026-06-15", amount: 340, status: "CHECKED_IN" },
      { id: "B-0995", roomNumber: "105", checkIn: "2026-05-10", checkOut: "2026-05-12", amount: 300, status: "CHECKED_OUT" }
    ]
  },
  {
    id: "G-5002",
    name: "Bruce Wayne",
    email: "bruce@waynecorp.com",
    phone: "+1 555-0007",
    nationality: "USA",
    documentType: "ID Card",
    documentNumber: "GOTH8877",
    address: "Wayne Manor, Gotham City",
    loyaltyTier: "GOLD",
    visitFrequency: 12,
    isVip: true,
    isActive: true,
    preferences: ["Absolute Privacy", "Black Coffee Only", "Late Check-Out"],
    tags: ["VIP", "CEO"],
    notes: "Requires secure garage parking.",
    stayHistory: [
      { id: "B-1002", roomNumber: "305", checkIn: "2026-06-14", checkOut: "2026-06-20", amount: 1800, status: "CONFIRMED" }
    ]
  },
  {
    id: "G-5003",
    name: "Clark Kent",
    email: "clark.kent@dailyplanet.com",
    phone: "+1 555-0144",
    nationality: "USA",
    documentType: "Driver License",
    documentNumber: "METRO7654",
    address: "344 Clinton St, Metropolis",
    loyaltyTier: "BRONZE",
    visitFrequency: 1,
    isVip: false,
    isActive: true,
    preferences: ["Extra Towels", "Desk Workspace"],
    tags: ["Reporter"],
    notes: "Travels light. Prefers physical keys.",
    stayHistory: [
      { id: "B-1003", roomNumber: "402", checkIn: "2026-06-12", checkOut: "2026-06-14", amount: 240, status: "CONFIRMED" }
    ]
  },
  {
    id: "G-5004",
    name: "Diana Prince",
    email: "diana@museum.org",
    phone: "+1 555-0188",
    nationality: "Greece",
    documentType: "Passport",
    documentNumber: "GRK11002",
    address: "Themyscira Embassy, Washington DC",
    loyaltyTier: "SILVER",
    visitFrequency: 2,
    isVip: true,
    isActive: false,
    preferences: ["Quiet Room", "Gym Near Room"],
    tags: ["VIP"],
    notes: "Active loyalty member. Prefers email checkout bills.",
    stayHistory: [
      { id: "B-1004", roomNumber: "204", checkIn: "2026-06-13", checkOut: "2026-06-14", amount: 220, status: "CHECKED_IN" }
    ]
  }
]

export const useGuestStore = create<GuestState>()(
  persist(
    (set, get) => ({
      guests: mockGuests,
      backupGuests: null,

      setGuests: (guests) => set({ guests }),

      addGuest: (guest) =>
        set((state) => ({ guests: [guest, ...state.guests] })),

      updateGuest: (id, updates) =>
        set((state) => ({
          guests: state.guests.map((g) =>
            g.id === id ? { ...g, ...updates } : g
          )
        })),

      deleteGuest: (id) =>
        set((state) => ({
          guests: state.guests.filter((g) => g.id !== id)
        })),

      incrementVisit: (id) =>
        set((state) => ({
          guests: state.guests.map((g) =>
            g.id === id ? { ...g, visitFrequency: g.visitFrequency + 1 } : g
          )
        })),

      handleWSGuestEvent: (eventType, payload) => {
        const guests = get().guests
        const exists = guests.some((g) => g.id === payload.id)

        switch (eventType) {
          case "guest.created":
            if (!exists) {
              const newG: Guest = {
                id: payload.id,
                name: payload.name || "New Guest",
                email: payload.email || "guest@example.com",
                phone: payload.phone || "N/A",
                nationality: payload.nationality || "USA",
                documentType: payload.documentType || "Passport",
                documentNumber: payload.documentNumber || "N/A",
                address: payload.address || "N/A",
                loyaltyTier: payload.loyaltyTier || "NONE",
                visitFrequency: payload.visitFrequency || 1,
                isVip: payload.isVip || false,
                isActive: payload.isActive !== undefined ? payload.isActive : true,
                preferences: payload.preferences || [],
                tags: payload.tags || [],
                notes: payload.notes || "",
                stayHistory: payload.stayHistory || []
              }
              set({ guests: [newG, ...guests] })
            }
            break

          case "guest.updated":
            if (exists) {
              get().updateGuest(payload.id, payload)
            }
            break

          case "guest.checked_in":
            if (exists) {
              get().incrementVisit(payload.id)
            }
            break
        }
      },

      saveBackup: () => set((state) => ({ backupGuests: [...state.guests] })),
      rollback: () => set((state) => ({ guests: state.backupGuests || state.guests, backupGuests: null })),
      clearBackup: () => set({ backupGuests: null })
    }),
    {
      name: "smartflexi-guests-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
