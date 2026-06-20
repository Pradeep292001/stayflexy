"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import InvoiceTable from "@/components/billing/InvoiceTable"
import { useInvoiceStore, Invoice } from "@/infrastructure/store/invoice-store"
import { Button } from "@smartflexi/shared-design-system"
import { PlusCircle } from "lucide-react"

export default function InvoicesRegistryPage() {
  const { createInvoice } = useInvoiceStore()
  const [isCreating, setIsCreating] = useState(false)
  
  // Invoice form states
  const [guestName, setGuestName] = useState("")
  const [guestEmail, setGuestEmail] = useState("")
  const [bookingId, setBookingId] = useState("")
  const [total, setTotal] = useState<number>(0)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!guestName || !guestEmail || total <= 0) return

    const newInvoice: Invoice = {
      id: "INV-" + Math.floor(1000 + Math.random() * 9000),
      bookingId: bookingId || "B-WALKIN",
      guestName,
      guestEmail,
      status: "pending",
      items: [
        { description: "General Lodge Room Rate Charges", quantity: 1, unitPrice: total, amount: total }
      ],
      subtotal: total,
      taxRate: 0.15,
      taxAmount: total * 0.15,
      discountAmount: 0,
      total: total + total * 0.15,
      createdDate: new Date().toISOString().slice(0, 16).replace("T", " "),
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16).replace("T", " ")
    }

    createInvoice(newInvoice)
    setGuestName("")
    setGuestEmail("")
    setBookingId("")
    setTotal(0)
    setIsCreating(false)
    alert(`Created pending invoice: ${newInvoice.id}`)
  }

  return (
    <PageContainer
      title="Invoices Registry"
      description="Verify customer billing records, check pending payment details, or issue manual corporate accounts invoices."
      action={
        <Button
          onClick={() => setIsCreating(!isCreating)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1"
        >
          <PlusCircle className="w-4 h-4" />
          Create Invoice
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Create Invoice Dialog Form */}
        {isCreating && (
          <form
            onSubmit={handleSubmit}
            className="p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-805 rounded-xl shadow-sm text-left space-y-4 max-w-xl"
          >
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Manual Invoice Entry Form
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Guest Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Guest Email</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. john@example.com"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Booking Ref (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. B-9988"
                  value={bookingId}
                  onChange={(e) => setBookingId(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Subtotal Fee ($)</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  placeholder="e.g. 250"
                  value={total || ""}
                  onChange={(e) => setTotal(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                onClick={() => setIsCreating(false)}
                className="bg-transparent hover:bg-slate-100 text-slate-500 text-[10px] font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold"
              >
                Save Invoice
              </Button>
            </div>
          </form>
        )}

        {/* Invoice Table Component */}
        <InvoiceTable />
      </div>
    </PageContainer>
  )
}
