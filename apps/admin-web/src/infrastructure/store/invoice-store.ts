import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface InvoiceItem {
  description: string
  quantity: number
  unitPrice: number
  amount: number
}

export interface Invoice {
  id: string
  bookingId: string
  guestName: string
  guestEmail: string
  status: "draft" | "pending" | "paid" | "overdue" | "cancelled"
  items: InvoiceItem[]
  subtotal: number
  taxRate: number
  taxAmount: number
  discountAmount: number
  total: number
  createdDate: string
  dueDate: string
}

interface InvoiceState {
  invoices: Invoice[]
  backupInvoices: Invoice[] | null

  // Actions
  createInvoice: (invoice: Invoice) => void
  updateInvoiceStatus: (id: string, status: Invoice["status"]) => void
  deleteInvoice: (id: string) => void
  handleWSInvoiceEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockInvoices: Invoice[] = [
  {
    id: "INV-1001",
    bookingId: "B-1001",
    guestName: "Alice Smith",
    guestEmail: "alice@example.com",
    status: "paid",
    items: [
      { description: "Room Rate (2 nights)", quantity: 2, unitPrice: 150, amount: 300 },
      { description: "Room Service - Spa Treatment", quantity: 1, unitPrice: 40, amount: 40 }
    ],
    subtotal: 340,
    taxRate: 0.15,
    taxAmount: 51,
    discountAmount: 0,
    total: 391,
    createdDate: "2026-06-13 10:00",
    dueDate: "2026-06-15 12:00"
  },
  {
    id: "INV-1002",
    bookingId: "B-1002",
    guestName: "Bruce Wayne",
    guestEmail: "bruce@waynecorp.com",
    status: "pending",
    items: [
      { description: "Presidential Suite (6 nights)", quantity: 6, unitPrice: 300, amount: 1800 }
    ],
    subtotal: 1800,
    taxRate: 0.15,
    taxAmount: 270,
    discountAmount: 100,
    total: 1970,
    createdDate: "2026-06-14 09:00",
    dueDate: "2026-06-20 12:00"
  }
]

export const useInvoiceStore = create<InvoiceState>()(
  persist(
    (set, get) => ({
      invoices: mockInvoices,
      backupInvoices: null,

      createInvoice: (invoice) =>
        set((state) => ({ invoices: [invoice, ...state.invoices] })),

      updateInvoiceStatus: (id, status) =>
        set((state) => ({
          invoices: state.invoices.map((inv) => (inv.id === id ? { ...inv, status } : inv))
        })),

      deleteInvoice: (id) =>
        set((state) => ({
          invoices: state.invoices.filter((inv) => inv.id !== id)
        })),

      handleWSInvoiceEvent: (eventType, payload) => {
        const invoices = get().invoices
        const exists = invoices.some((inv) => inv.id === payload.id)

        switch (eventType) {
          case "invoice.created":
            if (!exists) {
              const newInv: Invoice = {
                id: payload.id,
                bookingId: payload.bookingId || "B-N/A",
                guestName: payload.guestName || "Walk-In Guest",
                guestEmail: payload.guestEmail || "guest@example.com",
                status: payload.status || "draft",
                items: payload.items || [],
                subtotal: payload.subtotal || 0,
                taxRate: payload.taxRate || 0.15,
                taxAmount: payload.taxAmount || 0,
                discountAmount: payload.discountAmount || 0,
                total: payload.total || 0,
                createdDate: new Date().toISOString().slice(0, 16).replace("T", " "),
                dueDate: payload.dueDate || new Date().toISOString()
              }
              set({ invoices: [newInv, ...invoices] })
            }
            break

          case "invoice.updated":
            if (exists) {
              set({
                invoices: invoices.map((inv) => (inv.id === payload.id ? { ...inv, ...payload } : inv))
              })
            }
            break
        }
      },

      saveBackup: () => set((state) => ({ backupInvoices: [...state.invoices] })),
      rollback: () => set((state) => ({ invoices: state.backupInvoices || state.invoices, backupInvoices: null })),
      clearBackup: () => set({ backupInvoices: null })
    }),
    {
      name: "smartflexi-invoice-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
