"use client"

import React, { useState } from "react"
import { useDeveloperStore, ApiRequestLog } from "@/infrastructure/store/developer-store"
import { Search, Filter, AlertCircle, Clock, Calendar, CheckCircle } from "lucide-react"

export default function LogTable() {
  const { logs } = useDeveloperStore()
  
  const [searchTerm, setSearchTerm] = useState("")
  const [statusCodeFilter, setStatusCodeFilter] = useState<string>("all")

  // Filter logic
  const filteredLogs = logs.filter((log) => {
    const matchesSearch = log.path.toLowerCase().includes(searchTerm.toLowerCase()) || log.method.toLowerCase().includes(searchTerm.toLowerCase())

    let matchesStatus = true
    if (statusCodeFilter === "2xx") {
      matchesStatus = log.statusCode >= 200 && log.statusCode < 300
    } else if (statusCodeFilter === "4xx") {
      matchesStatus = log.statusCode >= 400 && log.statusCode < 500
    } else if (statusCodeFilter === "5xx") {
      matchesStatus = log.statusCode >= 500 && log.statusCode < 600
    }

    return matchesSearch && matchesStatus
  })

  return (
    <div className="space-y-4 text-left">
      {/* Filters Row */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-808 shadow-sm">
        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search request path (e.g. /v1/bookings)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-medium placeholder-slate-400"
          />
        </div>

        {/* Status code filters */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <span className="text-[10px] uppercase font-bold text-slate-400 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Code Filter:
          </span>
          {["all", "2xx", "4xx", "5xx"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusCodeFilter(status)}
              className={`px-3 py-1 text-[10px] font-bold rounded-lg border transition-all uppercase tracking-wider ${
                statusCodeFilter === status
                  ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                  : "bg-white text-slate-650 hover:bg-slate-50 border-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-808 dark:hover:bg-slate-900"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-350 dark:text-slate-650" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Request Logs</h4>
            <p className="text-xs text-slate-400 max-w-xs">
              No API requests matched the selected filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto text-xs">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
                  <th className="py-3 px-4">Request ID</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Endpoint API Path</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Latency</th>
                  <th className="py-3 px-4">Client IP</th>
                  <th className="py-3 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 dark:divide-slate-850">
                {filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors font-medium animate-fade-in"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-250">
                      {log.id}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase border ${
                        log.method === "GET"
                          ? "bg-blue-50/50 text-blue-600 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400"
                          : log.method === "POST"
                          ? "bg-emerald-50/50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400"
                          : "bg-amber-50/50 text-amber-600 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400"
                      }`}>
                        {log.method}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-650 dark:text-slate-350">{log.path}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase border ${
                        log.statusCode >= 200 && log.statusCode < 300
                          ? "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400"
                          : log.statusCode >= 400 && log.statusCode < 500
                          ? "bg-amber-55/10 text-amber-600 border-amber-250 dark:bg-amber-950/20 dark:text-amber-400"
                          : "bg-rose-55/10 text-rose-600 border-rose-200 dark:bg-rose-950/20 dark:text-rose-450"
                      }`}>
                        {log.statusCode}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                      <span className="flex items-center justify-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {log.latencyMs}ms
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-mono">{log.ipAddress}</td>
                    <td className="py-3 px-4 text-slate-450 text-[10px] font-mono">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {log.timestamp}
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
