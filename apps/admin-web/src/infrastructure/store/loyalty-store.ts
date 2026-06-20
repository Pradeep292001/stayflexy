import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface LoyaltyTransaction {
  id: string
  guestId: string
  type: "earn" | "redeem"
  points: number
  description: string
  date: string
}

export interface LoyaltyBalance {
  guestId: string
  pointsBalance: number
  pointsEarned: number
  pointsRedeemed: number
}

interface LoyaltyState {
  balances: LoyaltyBalance[]
  transactions: LoyaltyTransaction[]
  backupState: { balances: LoyaltyBalance[]; transactions: LoyaltyTransaction[] } | null

  // Actions
  addTransaction: (tx: LoyaltyTransaction) => void
  createBalance: (guestId: string) => void
  handleWSLoyaltyEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockBalances: LoyaltyBalance[] = [
  { guestId: "G-5001", pointsBalance: 2400, pointsEarned: 3400, pointsRedeemed: 1000 },
  { guestId: "G-5002", pointsBalance: 12000, pointsEarned: 12000, pointsRedeemed: 0 },
  { guestId: "G-5003", pointsBalance: 500, pointsEarned: 500, pointsRedeemed: 0 },
  { guestId: "G-5004", pointsBalance: 1500, pointsEarned: 1500, pointsRedeemed: 0 }
]

const mockTransactions: LoyaltyTransaction[] = [
  { id: "TX-9001", guestId: "G-5001", type: "earn", points: 1500, description: "Earned from stay B-1001", date: "2026-06-13 11:30" },
  { id: "TX-9002", guestId: "G-5001", type: "redeem", points: 1000, description: "Redeemed for room discount voucher", date: "2026-06-13 12:00" },
  { id: "TX-9003", guestId: "G-5002", type: "earn", points: 5000, description: "Earned from stay B-1002 deposit booking", date: "2026-06-11 09:30" }
]

export const useLoyaltyStore = create<LoyaltyState>()(
  persist(
    (set, get) => ({
      balances: mockBalances,
      transactions: mockTransactions,
      backupState: null,

      createBalance: (guestId) =>
        set((state) => {
          const exists = state.balances.some(b => b.guestId === guestId)
          if (exists) return {}
          return {
            balances: [...state.balances, { guestId, pointsBalance: 0, pointsEarned: 0, pointsRedeemed: 0 }]
          }
        }),

      addTransaction: (tx) =>
        set((state) => {
          const updatedBalances = state.balances.map((b) => {
            if (b.guestId === tx.guestId) {
              const delta = tx.type === "earn" ? tx.points : -tx.points
              return {
                ...b,
                pointsBalance: Math.max(0, b.pointsBalance + delta),
                pointsEarned: tx.type === "earn" ? b.pointsEarned + tx.points : b.pointsEarned,
                pointsRedeemed: tx.type === "redeem" ? b.pointsRedeemed + tx.points : b.pointsRedeemed
              }
            }
            return b
          })

          return {
            transactions: [tx, ...state.transactions],
            balances: updatedBalances
          }
        }),

      handleWSLoyaltyEvent: (eventType, payload) => {
        if (eventType === "loyalty.updated") {
          const { guestId, points, type, description } = payload
          if (!guestId || !points || !type) return

          const txId = `TX-${Math.floor(1000 + Math.random() * 9000)}`
          get().addTransaction({
            id: txId,
            guestId,
            type,
            points,
            description: description || "WebSocket sync update",
            date: new Date().toISOString().slice(0, 16).replace("T", " ")
          })
        }
      },

      saveBackup: () =>
        set((state) => ({
          backupState: {
            balances: [...state.balances],
            transactions: [...state.transactions]
          }
        })),

      rollback: () =>
        set((state) => ({
          balances: state.backupState?.balances || state.balances,
          transactions: state.backupState?.transactions || state.transactions,
          backupState: null
        })),

      clearBackup: () => set({ backupState: null })
    }),
    {
      name: "smartflexi-loyalty-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
