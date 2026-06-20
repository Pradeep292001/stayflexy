"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useInvoiceStore, Invoice } from "@/infrastructure/store/invoice-store"
import StatusBadge from "./StatusBadge"
import { Search, Filter, ArrowRight, Eye, Trash2, Edit2, AlertCircle } from "lucide-react"

export default function InvoiceTable() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"
  const { invoices, updateInvoiceStatus, deleteInvoice } = useInvoiceStore()
  
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  // Filter logic
  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      inv.guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.bookingId.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = statusFilter === "all" || inv.status === statusFilter

    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-4">
      {/* Filters & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search invoice ID, guest, booking..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-medium placeholder-slate-400"
          />
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <span className="text-[10px] uppercase font-bold text-slate-400 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          {["all", "draft", "pending", "paid", "overdue", "cancelled"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1 text-[10px] font-bold rounded-lg border transition-all uppercase tracking-wider ${
                statusFilter === status
                  ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                  : "bg-white text-slate-650 hover:bg-slate-50 border-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-800 dark:hover:bg-slate-900"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        {filteredInvoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-350 dark:text-slate-600" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Invoices Found</h4>
            <p className="text-xs text-slate-400 max-w-xs">
              No invoice records matched your search terms or filter configurations. Please update your inputs.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
                  <th className="py-3 px-4">Invoice ID</th>
                  <th className="py-3 px-4">Guest</th>
                  <th className="py-3 px-4">Booking Ref</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 dark:divide-slate-850 text-xs">
                {filteredInvoices.map((invoice) => (
                  <tr
                    key={invoice.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-850 dark:text-slate-150">
                      {invoice.id}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-750 dark:text-slate-200">{invoice.guestName}</div>
                      <div className="text-[10px] text-slate-400">{invoice.guestEmail}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[10px]">
                      {invoice.bookingId}
                    </td>
                    <td className="py-3 px-4 text-slate-500 text-[10px]">{invoice.createdDate}</td>
                    <td className="py-3 px-4 text-slate-500 text-[10px]">{invoice.dueDate}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-slate-800 dark:text-slate-100">
                      ${invoice.total.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <StatusBadge status={invoice.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/${locale}/billing/invoices/${invoice.id}`}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-500 transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        {invoice.status !== "paid" && invoice.status !== "cancelled" && (
                          <>
                            <button
                              onClick={() => updateInvoiceStatus(invoice.id, "paid")}
                              className="p-1 rounded hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-500 transition-colors"
                              title="Mark as Paid"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteInvoice(invoice.id)}
                              className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-500 transition-colors"
                              title="Delete/Cancel Invoice"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <Link
                          href={`/${locale}/billing/invoices/${invoice.id}`}
                          className="flex items-center gap-0.5 text-[9px] uppercase font-black text-slate-900 dark:text-white hover:underline pl-2 border-l border-slate-100 dark:border-slate-800"
                        >
                          Details
                          <ArrowRight className="w-2.5 h-2.5" />
                        </Link>
                      </div>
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
