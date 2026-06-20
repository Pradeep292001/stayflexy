import { useInvoiceStore, Invoice } from "../infrastructure/store/invoice-store"
import { usePaymentStore, Payment } from "../infrastructure/store/payment-store"
import { useFolioStore, Folio } from "../infrastructure/store/folio-store"
import { usePOSStore, Product } from "../infrastructure/store/pos-store"
import { useBillingStore, TaxConfiguration, RefundRequest, SettlementRecord } from "../infrastructure/store/billing-store"

describe("POS, Billing, and Invoice Management Core UI System Tests", () => {
  beforeEach(() => {
    // Reset Invoice Store Baseline
    useInvoiceStore.setState({
      invoices: [
        {
          id: "INV-1001",
          bookingId: "B-1001",
          guestName: "Alice Smith",
          guestEmail: "alice@example.com",
          status: "paid",
          items: [{ description: "Room Rate", quantity: 2, unitPrice: 150, amount: 300 }],
          subtotal: 300,
          taxRate: 0.15,
          taxAmount: 45,
          discountAmount: 0,
          total: 345,
          createdDate: "2026-06-13 10:00",
          dueDate: "2026-06-15 12:00"
        }
      ],
      backupInvoices: null
    })

    // Reset Payment Store Baseline
    usePaymentStore.setState({
      payments: [
        {
          id: "PAY-2001",
          invoiceId: "INV-1001",
          amount: 345,
          paymentMethod: "card",
          reference: "REF-CARD8877",
          status: "completed",
          timestamp: "2026-06-13 10:15"
        }
      ],
      backupPayments: null
    })

    // Reset Folio Store Baseline
    useFolioStore.setState({
      folios: [
        {
          id: "FOL-3001",
          bookingId: "B-1001",
          guestId: "G-5001",
          guestName: "Alice Smith",
          roomNumber: "101",
          charges: [
            { id: "FC-501", description: "Standard Room Rate", amount: 150, category: "room_rate", timestamp: "2026-06-13 15:00" }
          ]
        }
      ],
      backupFolios: null
    })

    // Reset POS Store Baseline
    usePOSStore.setState({
      cart: [],
      discountAmount: 0,
      taxRate: 0.15,
      backupCart: null
    })

    // Reset Billing Store Baseline
    useBillingStore.setState({
      taxes: [
        { id: "TAX-1", name: "Lodging Tax (City)", rate: 0.08, isActive: true },
        { id: "TAX-2", name: "Sales Tax (State)", rate: 0.05, isActive: false }
      ],
      settlements: [
        { id: "SET-6001", date: "2026-06-13", totalPayments: 3890, totalRefunds: 150, reconciled: true, settledBy: "Finance Auditor" }
      ],
      refunds: [
        { id: "REF-7001", invoiceId: "INV-1001", amount: 40, reason: "Guest did not use spa service", status: "pending", date: "2026-06-13 14:00" }
      ],
      backupState: null
    })
  })

  describe("Invoice Store Operations", () => {
    test("should create a manual invoice", () => {
      const store = useInvoiceStore.getState()
      const newInvoice: Invoice = {
        id: "INV-1002",
        bookingId: "B-1002",
        guestName: "Bruce Wayne",
        guestEmail: "bruce@wayne.com",
        status: "pending",
        items: [{ description: "Suite Charges", quantity: 1, unitPrice: 500, amount: 500 }],
        subtotal: 500,
        taxRate: 0.15,
        taxAmount: 75,
        discountAmount: 0,
        total: 575,
        createdDate: "2026-06-14 09:00",
        dueDate: "2026-06-20 12:00"
      }

      store.createInvoice(newInvoice)
      expect(useInvoiceStore.getState().invoices.length).toBe(2)
      expect(useInvoiceStore.getState().invoices[0].id).toBe("INV-1002")
    })

    test("should update invoice status and support rollback", () => {
      const store = useInvoiceStore.getState()
      store.saveBackup()

      store.updateInvoiceStatus("INV-1001", "cancelled")
      expect(useInvoiceStore.getState().invoices[0].status).toBe("cancelled")

      store.rollback()
      expect(useInvoiceStore.getState().invoices[0].status).toBe("paid")
    })

    test("should handle WS invoice.created event", () => {
      const store = useInvoiceStore.getState()
      const payload = {
        id: "INV-9999",
        bookingId: "B-9999",
        guestName: "WS Guest",
        guestEmail: "ws@example.com",
        status: "pending",
        total: 100
      }

      store.handleWSInvoiceEvent("invoice.created", payload)
      expect(useInvoiceStore.getState().invoices.length).toBe(2)
      expect(useInvoiceStore.getState().invoices[0].id).toBe("INV-9999")
    })
  })

  describe("Payment Store Operations", () => {
    test("should record a new payment transaction", () => {
      const store = usePaymentStore.getState()
      const newPay: Payment = {
        id: "PAY-2002",
        invoiceId: "INV-1002",
        amount: 500,
        paymentMethod: "card",
        reference: "REF-CARD9999",
        status: "completed",
        timestamp: "2026-06-14 10:00"
      }

      store.recordPayment(newPay)
      expect(usePaymentStore.getState().payments.length).toBe(2)
      expect(usePaymentStore.getState().payments[0].id).toBe("PAY-2002")
    })

    test("should handle WS payment.completed and payment.failed events", () => {
      const store = usePaymentStore.getState()
      
      store.handleWSPaymentEvent("payment.completed", {
        id: "PAY-WS-001",
        invoiceId: "INV-1002",
        amount: 250,
        paymentMethod: "cash",
        reference: "REF-CASHWS"
      })

      expect(usePaymentStore.getState().payments.length).toBe(2)
      expect(usePaymentStore.getState().payments[0].status).toBe("completed")

      store.handleWSPaymentEvent("payment.failed", {
        id: "PAY-WS-002",
        invoiceId: "INV-1002",
        amount: 250,
        paymentMethod: "card",
        reference: "REF-CARDFAIL"
      })

      expect(usePaymentStore.getState().payments.length).toBe(3)
      expect(usePaymentStore.getState().payments[0].status).toBe("failed")
    })
  })

  describe("Folio Store Operations", () => {
    test("should add a charge to room folio", () => {
      const store = useFolioStore.getState()
      store.addChargeToFolio("B-1001", {
        id: "FC-599",
        description: "Laundry Service",
        amount: 30,
        category: "addon",
        timestamp: "2026-06-14 10:00"
      })

      const folio = useFolioStore.getState().folios[0]
      expect(folio.charges.length).toBe(2)
      expect(folio.charges[1].id).toBe("FC-599")
    })
  })

  describe("POS Store Operations", () => {
    test("should add product to cart, update quantity, and set discount", () => {
      const store = usePOSStore.getState()
      const product: Product = { id: "P-801", name: "Club Sandwich", category: "restaurant", price: 12 }

      store.addToCart(product)
      expect(usePOSStore.getState().cart.length).toBe(1)
      expect(usePOSStore.getState().cart[0].quantity).toBe(1)

      store.updateCartItemQty("P-801", 3)
      expect(usePOSStore.getState().cart[0].quantity).toBe(3)

      store.setDiscountAmount(5)
      expect(usePOSStore.getState().discountAmount).toBe(5)
    })
  })

  describe("Billing Store Operations", () => {
    test("should update tax configuration rate", () => {
      const store = useBillingStore.getState()
      store.updateTaxRate("TAX-1", 0.10)

      expect(useBillingStore.getState().taxes[0].rate).toBe(0.10)
    })

    test("should submit refund tickets and support manager approvals", () => {
      const store = useBillingStore.getState()
      const refund: RefundRequest = {
        id: "REF-7002",
        invoiceId: "INV-1001",
        amount: 25,
        reason: "Tax double count",
        status: "pending",
        date: "2026-06-14 10:00"
      }

      store.requestRefund(refund)
      expect(useBillingStore.getState().refunds.length).toBe(2)

      store.approveRefund("REF-7002")
      expect(useBillingStore.getState().refunds[0].status).toBe("approved")

      store.rejectRefund("REF-7001")
      expect(useBillingStore.getState().refunds[1].status).toBe("rejected")
    })

    test("should handle WS refund.completed event", () => {
      const store = useBillingStore.getState()
      store.handleWSRefundEvent("refund.completed", {
        id: "REF-WS-77",
        invoiceId: "INV-1001",
        amount: 50,
        reason: "Overcharge returning"
      })

      expect(useBillingStore.getState().refunds.length).toBe(2)
      expect(useBillingStore.getState().refunds[0].status).toBe("approved")
    })
  })
})
