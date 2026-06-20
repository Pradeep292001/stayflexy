"use client"

import React, { useState } from "react"
import { useSyncStore, SyncRecord } from "@/infrastructure/store/sync-store"
import { Search, Filter, RefreshCcw, CheckCircle, XCircle, AlertCircle, Calendar } from "lucide-react"

export default function SyncTable() {
  const { syncHistory } = useSyncStore()
  
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  // Filter logs
  const filteredHistory = syncHistory.filter((rec) => {
    const matchesSearch =
      rec.providerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.syncType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.id.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = statusFilter === "all" || rec.status === statusFilter

    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-4">
      {/* Filters Row */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-808 shadow-sm">
        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search sync ID, channel, type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-medium placeholder-slate-400"
          />
        </div>

        {/* Status filters */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <span className="text-[10px] uppercase font-bold text-slate-400 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Filter status:
          </span>
          {["all", "completed", "failed", "syncing"].map((status) => (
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

      {/* Logs Table */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden text-left">
        {filteredHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-350 dark:text-slate-650" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Logs Found</h4>
            <p className="text-xs text-slate-400 max-w-xs">
              No synchronization events matched your criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
                  <th className="py-3 px-4">Sync Reference</th>
                  <th className="py-3 px-4">OTA Channel</th>
                  <th className="py-3 px-4">Sync Type</th>
                  <th className="py-3 px-4">Description / Details</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 dark:divide-slate-850 text-xs">
                {filteredHistory.map((rec) => (
                  <tr
                    key={rec.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-250">
                      {rec.id}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-200">
                      {rec.providerName}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase font-extrabold text-blue-600 dark:text-blue-400">
                        <RefreshCcw className="w-3 h-3" />
                        {rec.syncType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-550 dark:text-slate-350 leading-relaxed max-w-xs truncate" title={rec.details}>
                      {rec.details}
                    </td>
                    <td className="py-3 px-4 text-slate-450 text-[10px]">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {rec.timestamp}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase border tracking-wider ${
                          rec.status === "completed"
                            ? "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50"
                            : rec.status === "syncing"
                            ? "bg-amber-55/10 text-amber-600 border-amber-250 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/50"
                            : "bg-rose-55/10 text-rose-600 border-rose-200 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/50"
                        }`}
                      >
                        {rec.status === "completed" ? (
                          <CheckCircle className="w-3 h-3 text-emerald-500" />
                        ) : rec.status === "syncing" ? (
                          <RefreshCcw className="w-3 h-3 text-amber-500 animate-spin" />
                        ) : (
                          <XCircle className="w-3 h-3 text-rose-500" />
                        )}
                        {rec.status}
                      </span>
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
