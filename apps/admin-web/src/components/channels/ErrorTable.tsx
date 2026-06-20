"use client"

import React, { useState } from "react"
import { useSyncStore } from "@/infrastructure/store/sync-store"
import { useReservationStore } from "@/infrastructure/store/reservation-store"
import { AlertCircle, RefreshCw, Trash2, Calendar, CheckCircle } from "lucide-react"

export default function ErrorTable() {
  const { syncHistory, updateSyncRecordStatus } = useSyncStore()
  const { reservations, updateReservationStatus } = useReservationStore()

  // Aggregate errors from syncHistory (failed syncs) & reservations (failed/duplicate bookings)
  const syncErrors = syncHistory
    .filter((s) => s.status === "failed")
    .map((s) => ({
      id: s.id,
      source: s.providerName,
      type: `Sync: ${s.syncType}`,
      description: s.details,
      timestamp: s.timestamp,
      raw: s
    }))

  const bookingErrors = reservations
    .filter((r) => r.status === "failed" || r.status === "duplicate")
    .map((r) => ({
      id: r.id,
      source: r.providerName,
      type: `Import: ${r.status}`,
      description: r.errorMessage || "Booking import mapping error.",
      timestamp: r.checkInDate + " (Stay)",
      raw: r
    }))

  const allErrors = [...syncErrors, ...bookingErrors]
  const [retryingId, setRetryingId] = useState<string | null>(null)

  const handleRetry = (err: typeof allErrors[0]) => {
    setRetryingId(err.id)

    setTimeout(() => {
      if (err.type.startsWith("Sync")) {
        updateSyncRecordStatus(err.id, "completed", "Re-pushed payload. API response cleared OK.")
      } else {
        updateReservationStatus(err.id, "imported")
      }
      setRetryingId(null)
      alert(`Successfully resolved and cleared error ID: ${err.id}`)
    }, 1000)
  }

  return (
    <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden text-left">
      <div className="p-4 border-b border-slate-100 dark:border-slate-850 flex justify-between items-center">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 text-rose-500" />
          API Error Resolution Center ({allErrors.length})
        </h3>
      </div>

      {allErrors.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center space-y-2">
          <CheckCircle className="w-8 h-8 text-emerald-500" />
          <h4 className="text-sm font-bold text-slate-700 dark:text-slate-350">Connection Status Normal</h4>
          <p className="text-xs text-slate-400 max-w-xs">
            Zero API sync timeouts or database duplication clashes reported.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto text-xs">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
                <th className="py-3 px-4">Error Reference</th>
                <th className="py-3 px-4">OTA Source</th>
                <th className="py-3 px-4">Error Category</th>
                <th className="py-3 px-4">Fail Justification Details</th>
                <th className="py-3 px-4">Filing Time</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150 dark:divide-slate-850">
              {allErrors.map((err) => (
                <tr
                  key={err.id}
                  className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors"
                >
                  <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-250">
                    {err.id}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-200">
                    {err.source}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-block px-2 py-0.5 rounded text-[9px] uppercase tracking-wider font-extrabold bg-rose-50 text-rose-600 border border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/50">
                      {err.type}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-550 dark:text-slate-350 leading-relaxed max-w-xs truncate" title={err.description}>
                    {err.description}
                  </td>
                  <td className="py-3 px-4 text-slate-450 text-[10px]">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {err.timestamp}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleRetry(err)}
                      disabled={retryingId === err.id}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 text-[9px] font-extrabold uppercase transition-all disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${retryingId === err.id ? "animate-spin" : ""}`} />
                      {retryingId === err.id ? "Retrying..." : "Retry Sync"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
