"use client"

import React, { useState } from "react"
import { useFolioStore, FolioCharge, Folio } from "@/infrastructure/store/folio-store"
import { useInvoiceStore } from "@/infrastructure/store/invoice-store"
import { Card, CardHeader, CardTitle, CardContent, Button } from "@smartflexi/shared-design-system"
import { Plus, Trash, FileText, User, Home, PlusCircle, Receipt } from "lucide-react"

interface FolioCardProps {
  folio: Folio
}

export default function FolioCard({ folio }: FolioCardProps) {
  const { addChargeToFolio } = useFolioStore()
  const { createInvoice } = useInvoiceStore()

  // Form states to add charge
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState<number>(0)
  const [category, setCategory] = useState<FolioCharge["category"]>("addon")
  const [isAdding, setIsAdding] = useState(false)

  // Calculations
  const subtotal = folio.charges.reduce((acc, c) => acc + c.amount, 0)
  const taxRate = 0.15
  const taxAmount = subtotal * taxRate
  const total = subtotal + taxAmount

  const handleAddCharge = (e: React.FormEvent) => {
    e.preventDefault()
    if (!description || amount <= 0) return

    const newCharge: FolioCharge = {
      id: "FC-" + Math.floor(Math.random() * 10000),
      description,
      amount,
      category,
      timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
    }

    addChargeToFolio(folio.bookingId, newCharge)
    setDescription("")
    setAmount(0)
    setIsAdding(false)
  }

  const handleGenerateInvoice = () => {
    const newInvoice = {
      id: "INV-" + Math.floor(1000 + Math.random() * 9000),
      bookingId: folio.bookingId,
      guestName: folio.guestName,
      guestEmail: `${folio.guestName.toLowerCase().replace(" ", "")}@example.com`,
      status: "pending" as const,
      items: folio.charges.map((c) => ({
        description: c.description,
        quantity: 1,
        unitPrice: c.amount,
        amount: c.amount
      })),
      subtotal,
      taxRate,
      taxAmount,
      discountAmount: 0,
      total,
      createdDate: new Date().toISOString().slice(0, 16).replace("T", " "),
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16).replace("T", " ")
    }
    createInvoice(newInvoice)
    alert(`Invoice ${newInvoice.id} generated for guest ${folio.guestName}!`)
  }

  return (
    <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-left">
      <CardContent className="p-6 space-y-6">
        {/* Guest Folio info header */}
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-850">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Folio Profile</span>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100">{folio.guestName}</h3>
              <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 font-mono text-[9px] font-bold">
                {folio.id}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-450">
              <span className="flex items-center gap-1">
                <Home className="w-3.5 h-3.5 text-slate-400" /> Room {folio.roomNumber}
              </span>
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400" /> Booking: {folio.bookingId}
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setIsAdding(!isAdding)}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 text-[10px] font-bold flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              Add Charge
            </Button>
            <Button
              onClick={handleGenerateInvoice}
              className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1.5"
            >
              <Receipt className="w-4 h-4" />
              Generate Invoice
            </Button>
          </div>
        </div>

        {/* Add Charge Form */}
        {isAdding && (
          <form onSubmit={handleAddCharge} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">New Folio Entry</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Description</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mini Bar Soda, Room Upgrade"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Amount ($)</label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={amount || ""}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 border rounded bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FolioCharge["category"])}
                  className="w-full px-3 py-1.5 border rounded bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                >
                  <option value="room_rate">Room Rate</option>
                  <option value="addon">Add-On Service</option>
                  <option value="adjustment">Adjustment/Discount</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                onClick={() => setIsAdding(false)}
                className="bg-transparent hover:bg-slate-100 text-slate-500 text-[10px]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-[10px]"
              >
                Submit Entry
              </Button>
            </div>
          </form>
        )}

        {/* Charges list table */}
        <div className="border border-slate-100 dark:border-slate-850 rounded-lg overflow-hidden">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 text-[10px] font-bold uppercase tracking-wider text-slate-450 border-b border-slate-100 dark:border-slate-850 text-left">
                <th className="py-2.5 px-4">Item Details</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4">Logged Time</th>
                <th className="py-2.5 px-4 text-right">Fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-xs">
              {folio.charges.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">
                    No charges exist on this folio registry.
                  </td>
                </tr>
              ) : (
                folio.charges.map((charge) => (
                  <tr key={charge.id} className="hover:bg-slate-50/20 dark:hover:bg-slate-900/10">
                    <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">
                      {charge.description}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[9px] uppercase tracking-wider font-extrabold border ${
                          charge.category === "room_rate"
                            ? "bg-blue-50/50 text-blue-600 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/50"
                            : charge.category === "addon"
                            ? "bg-purple-50/50 text-purple-600 border-purple-200 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900/50"
                            : "bg-rose-50/50 text-rose-600 border-rose-200 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/50"
                        }`}
                      >
                        {charge.category.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-450 text-[10px]">{charge.timestamp}</td>
                    <td className="py-3 px-4 text-right font-black text-slate-800 dark:text-slate-100">
                      ${charge.amount.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Ledger Breakdown Calculations */}
        <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-850">
          <div className="w-full sm:max-w-xs space-y-2 text-xs font-semibold text-slate-500">
            <div className="flex justify-between">
              <span>Folio Subtotal</span>
              <span className="text-slate-800 dark:text-slate-200">${subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 dark:border-slate-900 pb-2">
              <span>Estimated Lodging Tax (15%)</span>
              <span className="text-slate-800 dark:text-slate-200">${taxAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-baseline pt-2">
              <span className="text-sm font-extrabold uppercase text-slate-800 dark:text-slate-100">Total Balance</span>
              <span className="text-lg font-black text-blue-600 dark:text-blue-400">
                ${total.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
