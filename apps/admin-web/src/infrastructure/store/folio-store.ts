import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface FolioCharge {
  id: string
  description: string
  amount: number
  category: "room_rate" | "addon" | "adjustment"
  timestamp: string
}

export interface Folio {
  id: string
  bookingId: string
  guestId: string
  guestName: string
  roomNumber: string
  charges: FolioCharge[]
}

interface FolioState {
  folios: Folio[]
  backupFolios: Folio[] | null

  // Actions
  createFolio: (folio: Folio) => void
  addChargeToFolio: (bookingId: string, charge: FolioCharge) => void
  deleteFolio: (id: string) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockFolios: Folio[] = [
  {
    id: "FOL-3001",
    bookingId: "B-1001",
    guestId: "G-5001",
    guestName: "Alice Smith",
    roomNumber: "101",
    charges: [
      { id: "FC-501", description: "Standard Room Rate (Night 1)", amount: 150, category: "room_rate", timestamp: "2026-06-13 15:00" },
      { id: "FC-502", description: "Standard Room Rate (Night 2)", amount: 150, category: "room_rate", timestamp: "2026-06-14 15:00" },
      { id: "FC-503", description: "SPA Treatment", amount: 40, category: "addon", timestamp: "2026-06-13 18:00" }
    ]
  },
  {
    id: "FOL-3002",
    bookingId: "B-1002",
    guestId: "G-5002",
    guestName: "Bruce Wayne",
    roomNumber: "305",
    charges: [
      { id: "FC-504", description: "Presidential Suite Rate (Night 1)", amount: 300, category: "room_rate", timestamp: "2026-06-14 15:00" }
    ]
  }
]

export const useFolioStore = create<FolioState>()(
  persist(
    (set) => ({
      folios: mockFolios,
      backupFolios: null,

      createFolio: (folio) =>
        set((state) => ({ folios: [folio, ...state.folios] })),

      addChargeToFolio: (bookingId, charge) =>
        set((state) => ({
          folios: state.folios.map((fol) =>
            fol.bookingId === bookingId
              ? { ...fol, charges: [...fol.charges, charge] }
              : fol
          )
        })),

      deleteFolio: (id) =>
        set((state) => ({
          folios: state.folios.filter((fol) => fol.id !== id)
        })),

      saveBackup: () => set((state) => ({ backupFolios: [...state.folios] })),
      rollback: () => set((state) => ({ folios: state.backupFolios || state.folios, backupFolios: null })),
      clearBackup: () => set({ backupFolios: null })
    }),
    {
      name: "smartflexi-folio-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
