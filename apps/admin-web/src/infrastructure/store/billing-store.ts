import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface TaxConfiguration {
  id: string
  name: string
  rate: number
  isActive: boolean
}

export interface SettlementRecord {
  id: string
  date: string
  totalPayments: number
  totalRefunds: number
  reconciled: boolean
  settledBy: string
}

export interface RefundRequest {
  id: string
  invoiceId: string
  amount: number
  reason: string
  status: "pending" | "approved" | "rejected"
  date: string
}

interface BillingState {
  taxes: TaxConfiguration[]
  settlements: SettlementRecord[]
  refunds: RefundRequest[]
  backupState: {
    taxes: TaxConfiguration[]
    settlements: SettlementRecord[]
    refunds: RefundRequest[]
  } | null

  // Actions
  updateTaxRate: (id: string, rate: number) => void
  requestRefund: (refund: RefundRequest) => void
  approveRefund: (id: string) => void
  rejectRefund: (id: string) => void
  addSettlement: (record: SettlementRecord) => void
  handleWSRefundEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockTaxes: TaxConfiguration[] = [
  { id: "TAX-1", name: "Lodging Tax (City)", rate: 0.08, isActive: true },
  { id: "TAX-2", name: "Service & Resort Fee", rate: 0.07, isActive: true },
  { id: "TAX-3", name: "Sales Tax (State)", rate: 0.05, isActive: false }
]

const mockSettlements: SettlementRecord[] = [
  { id: "SET-6001", date: "2026-06-13", totalPayments: 3890, totalRefunds: 150, reconciled: true, settledBy: "Finance Auditor" }
]

const mockRefunds: RefundRequest[] = [
  { id: "REF-7001", invoiceId: "INV-1001", amount: 40, reason: "Guest did not use spa service voucher.", status: "pending", date: "2026-06-13 14:00" }
]

export const useBillingStore = create<BillingState>()(
  persist(
    (set, get) => ({
      taxes: mockTaxes,
      settlements: mockSettlements,
      refunds: mockRefunds,
      backupState: null,

      updateTaxRate: (id, rate) =>
        set((state) => ({
          taxes: state.taxes.map((t) => (t.id === id ? { ...t, rate } : t))
        })),

      requestRefund: (refund) =>
        set((state) => ({ refunds: [refund, ...state.refunds] })),

      approveRefund: (id) =>
        set((state) => ({
          refunds: state.refunds.map((ref) => (ref.id === id ? { ...ref, status: "approved" } : ref))
        })),

      rejectRefund: (id) =>
        set((state) => ({
          refunds: state.refunds.map((ref) => (ref.id === id ? { ...ref, status: "rejected" } : ref))
        })),

      addSettlement: (record) =>
        set((state) => ({ settlements: [record, ...state.settlements] })),

      handleWSRefundEvent: (eventType, payload) => {
        if (eventType === "refund.completed") {
          const refunds = get().refunds
          const exists = refunds.some((ref) => ref.id === payload.id)
          if (exists) {
            get().approveRefund(payload.id)
          } else {
            get().requestRefund({
              id: payload.id,
              invoiceId: payload.invoiceId || "INV-N/A",
              amount: payload.amount || 0,
              reason: payload.reason || "WS sync refund",
              status: "approved",
              date: new Date().toISOString().slice(0, 16).replace("T", " ")
            })
          }
        }
      },

      saveBackup: () =>
        set((state) => ({
          backupState: {
            taxes: [...state.taxes],
            settlements: [...state.settlements],
            refunds: [...state.refunds]
          }
        })),

      rollback: () =>
        set((state) => ({
          taxes: state.backupState?.taxes || state.taxes,
          settlements: state.backupState?.settlements || state.settlements,
          refunds: state.backupState?.refunds || state.refunds,
          backupState: null
        })),

      clearBackup: () => set({ backupState: null })
    }),
    {
      name: "smartflexi-billing-main-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
