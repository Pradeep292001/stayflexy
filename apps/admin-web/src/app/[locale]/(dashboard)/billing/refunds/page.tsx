"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import { useBillingStore, RefundRequest } from "@/infrastructure/store/billing-store"
import { Button } from "@smartflexi/shared-design-system"
import { PlusCircle, Check, X, ClipboardList, AlertCircle, Calendar } from "lucide-react"

export default function RefundManagementPage() {
  const { refunds, requestRefund, approveRefund, rejectRefund } = useBillingStore()
  
  const [isRequesting, setIsRequesting] = useState(false)
  const [invoiceId, setInvoiceId] = useState("")
  const [amount, setAmount] = useState<number>(0)
  const [reason, setReason] = useState("")

  const [statusFilter, setStatusFilter] = useState<string>("all")

  const handleRequestRefund = (e: React.FormEvent) => {
    e.preventDefault()
    if (!invoiceId || amount <= 0 || !reason) return

    const newRefund: RefundRequest = {
      id: "REF-" + Math.floor(7000 + Math.random() * 3000),
      invoiceId,
      amount,
      reason,
      status: "pending",
      date: new Date().toISOString().slice(0, 16).replace("T", " ")
    }

    requestRefund(newRefund)
    setInvoiceId("")
    setAmount(0)
    setReason("")
    setIsRequesting(false)
    alert(`Refund ticket ${newRefund.id} submitted for approval.`)
  }

  // Filtering
  const filteredRefunds = refunds.filter((ref) => {
    return statusFilter === "all" || ref.status === statusFilter
  })

  return (
    <PageContainer
      title="Refund Operations"
      description="Inspect guest refund tickets, process digital credit claims, configure reimbursement rules, and run supervisor audits."
      action={
        <Button
          onClick={() => setIsRequesting(!isRequesting)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1"
        >
          <PlusCircle className="w-4 h-4" />
          Request Refund
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Manual Refund Form */}
        {isRequesting && (
          <form
            onSubmit={handleRequestRefund}
            className="p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-805 rounded-xl shadow-sm text-left space-y-4 max-w-md"
          >
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
              File Refund Ticket
            </h3>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Invoice ID Target</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. INV-1001"
                  value={invoiceId}
                  onChange={(e) => setInvoiceId(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Refund Amount ($)</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  placeholder="e.g. 50"
                  value={amount || ""}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Reason for Refund</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Provide audit justification..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                onClick={() => setIsRequesting(false)}
                className="bg-transparent hover:bg-slate-100 text-slate-500 text-[10px] font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold"
              >
                Submit Ticket
              </Button>
            </div>
          </form>
        )}

        {/* Filters bar */}
        <div className="flex items-center gap-1.5 justify-start border-b border-slate-100 dark:border-slate-900 pb-3 text-left">
          <span className="text-[10px] font-bold uppercase text-slate-400 mr-2 flex items-center gap-1">
            <ClipboardList className="w-3.5 h-3.5" /> Tabs:
          </span>
          {["all", "pending", "approved", "rejected"].map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-1 text-[10px] font-bold rounded-lg border transition-all uppercase tracking-wider ${
                statusFilter === filter
                  ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                  : "bg-white text-slate-650 hover:bg-slate-50 border-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-800 dark:hover:bg-slate-900"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Refund Tickets List */}
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden text-left">
          {filteredRefunds.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-slate-350 dark:text-slate-650" />
              <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Tickets Logged</h4>
              <p className="text-xs text-slate-400 max-w-xs">
                No refund requests match this filter context.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
                    <th className="py-3 px-4">Ticket ID</th>
                    <th className="py-3 px-4">Invoice ID</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Justification Reason</th>
                    <th className="py-3 px-4">Filing Time</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Approval Decisions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 dark:divide-slate-850 text-xs">
                  {filteredRefunds.map((ref) => (
                    <tr
                      key={ref.id}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                        {ref.id}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">{ref.invoiceId}</td>
                      <td className="py-3 px-4 font-black text-rose-500">-${ref.amount.toLocaleString()}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 leading-normal max-w-xs truncate" title={ref.reason}>
                        {ref.reason}
                      </td>
                      <td className="py-3 px-4 text-slate-450 text-[10px]">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {ref.date}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase border tracking-wider ${
                            ref.status === "approved"
                              ? "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50"
                              : ref.status === "rejected"
                              ? "bg-rose-55/10 text-rose-600 border-rose-200 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/50"
                              : "bg-amber-55/10 text-amber-600 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/50"
                          }`}
                        >
                          {ref.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {ref.status === "pending" ? (
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => approveRefund(ref.id)}
                              className="p-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-600 dark:bg-emerald-950/20 dark:hover:bg-emerald-900/30 dark:text-emerald-400 transition-colors"
                              title="Approve Refund"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => rejectRefund(ref.id)}
                              className="p-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/20 dark:hover:bg-rose-900/30 dark:text-rose-450 transition-colors"
                              title="Reject Refund"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">Audited</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  )
}
