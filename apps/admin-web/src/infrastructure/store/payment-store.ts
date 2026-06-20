import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface Payment {
  id: string
  invoiceId: string
  amount: number
  paymentMethod: "card" | "cash" | "split"
  reference: string | null
  status: "completed" | "failed"
  timestamp: string
}

interface PaymentState {
  payments: Payment[]
  backupPayments: Payment[] | null

  // Actions
  recordPayment: (payment: Payment) => void
  handleWSPaymentEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockPayments: Payment[] = [
  {
    id: "PAY-2001",
    invoiceId: "INV-1001",
    amount: 391,
    paymentMethod: "card",
    reference: "REF-CARD8877",
    status: "completed",
    timestamp: "2026-06-13 10:15"
  }
]

export const usePaymentStore = create<PaymentState>()(
  persist(
    (set, get) => ({
      payments: mockPayments,
      backupPayments: null,

      recordPayment: (payment) =>
        set((state) => ({ payments: [payment, ...state.payments] })),

      handleWSPaymentEvent: (eventType, payload) => {
        const payments = get().payments
        const exists = payments.some((p) => p.id === payload.id)

        switch (eventType) {
          case "payment.completed":
            if (!exists) {
              const newPay: Payment = {
                id: payload.id,
                invoiceId: payload.invoiceId || "INV-N/A",
                amount: payload.amount || 0,
                paymentMethod: payload.paymentMethod || "cash",
                reference: payload.reference || "REF-WS",
                status: "completed",
                timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
              }
              set({ payments: [newPay, ...payments] })
            }
            break

          case "payment.failed":
            if (!exists) {
              const newPay: Payment = {
                id: payload.id,
                invoiceId: payload.invoiceId || "INV-N/A",
                amount: payload.amount || 0,
                paymentMethod: payload.paymentMethod || "cash",
                reference: payload.reference || "REF-WS",
                status: "failed",
                timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
              }
              set({ payments: [newPay, ...payments] })
            }
            break
        }
      },

      saveBackup: () => set((state) => ({ backupPayments: [...state.payments] })),
      rollback: () => set((state) => ({ payments: state.backupPayments || state.payments, backupPayments: null })),
      clearBackup: () => set({ backupPayments: null })
    }),
    {
      name: "smartflexi-payment-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
