"use client"

import React, { useState } from "react"
import { usePaymentStore, Payment } from "@/infrastructure/store/payment-store"
import { Search, CreditCard, DollarSign, RefreshCcw, CheckCircle, XCircle } from "lucide-react"

export default function PaymentTable() {
  const { payments } = usePaymentStore()
  const [searchTerm, setSearchTerm] = useState("")
  const [methodFilter, setMethodFilter] = useState<string>("all")

  const filteredPayments = payments.filter((pay) => {
    const matchesSearch =
      pay.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pay.invoiceId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (pay.reference && pay.reference.toLowerCase().includes(searchTerm.toLowerCase()))

    const matchesMethod = methodFilter === "all" || pay.paymentMethod === methodFilter

    return matchesSearch && matchesMethod
  })

  return (
    <div className="space-y-4">
      {/* Search & Filter Header */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search payment ID, invoice, reference..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-medium placeholder-slate-400"
          />
        </div>

        {/* Method Selector */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <span className="text-[10px] uppercase font-bold text-slate-400 mr-1">Method:</span>
          {["all", "card", "cash", "split"].map((method) => (
            <button
              key={method}
              onClick={() => setMethodFilter(method)}
              className={`px-3 py-1 text-[10px] font-bold rounded-lg border transition-all uppercase tracking-wider ${
                methodFilter === method
                  ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                  : "bg-white text-slate-650 hover:bg-slate-50 border-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-800 dark:hover:bg-slate-900"
              }`}
            >
              {method}
            </button>
          ))}
        </div>
      </div>

      {/* Table grid */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden text-left">
        {filteredPayments.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center space-y-2">
            <CreditCard className="w-8 h-8 text-slate-350 dark:text-slate-600" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Payments Logged</h4>
            <p className="text-xs text-slate-400 max-w-xs">
              There are no payment transaction records that match your filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
                  <th className="py-3 px-4">Payment ID</th>
                  <th className="py-3 px-4">Invoice ID</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Reference No.</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Settled Sum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 dark:divide-slate-850 text-xs">
                {filteredPayments.map((pay) => (
                  <tr
                    key={pay.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                      {pay.id}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-550 dark:text-slate-400 text-[11px]">
                      {pay.invoiceId}
                    </td>
                    <td className="py-3 px-4 uppercase font-bold text-[10px] text-slate-600 dark:text-slate-400">
                      <span className="flex items-center gap-1.5">
                        {pay.paymentMethod === "card" && <CreditCard className="w-3.5 h-3.5 text-blue-500" />}
                        {pay.paymentMethod === "cash" && <DollarSign className="w-3.5 h-3.5 text-emerald-500" />}
                        {pay.paymentMethod === "split" && <RefreshCcw className="w-3.5 h-3.5 text-amber-500" />}
                        {pay.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      {pay.reference || "—"}
                    </td>
                    <td className="py-3 px-4 text-slate-450 text-[10px]">{pay.timestamp}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase border tracking-wider ${
                          pay.status === "completed"
                            ? "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50"
                            : "bg-rose-55/10 text-rose-600 border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50"
                        }`}
                      >
                        {pay.status === "completed" ? (
                          <CheckCircle className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <XCircle className="w-3 h-3 text-rose-500" />
                        )}
                        {pay.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-black text-slate-800 dark:text-slate-100">
                      ${pay.amount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
