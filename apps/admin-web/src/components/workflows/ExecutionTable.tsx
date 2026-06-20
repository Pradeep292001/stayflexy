"use client"

import React, { useState } from "react"
import { useExecutionStore, WorkflowExecution } from "@/infrastructure/store/execution-store"
import { Search, Filter, PlayCircle, CheckCircle, XCircle, RefreshCw, AlertCircle, Calendar } from "lucide-react"

export default function ExecutionTable() {
  const { executions, updateExecutionStatus } = useExecutionStore()
  
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  // Filter executions
  const filteredExecutions = executions.filter((exec) => {
    const matchesSearch =
      exec.workflowName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exec.triggeredBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exec.id.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = statusFilter === "all" || exec.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const handleRetryManual = (id: string) => {
    updateExecutionStatus(id, "running", undefined, "Retrying execution push manually from console.")
    setTimeout(() => {
      updateExecutionStatus(id, "completed", new Date().toISOString().slice(0, 19).replace("T", " "), "Manually re-run successfully. All nodes compiled.")
      alert("Workflow re-run execution success!")
    }, 1000)
  }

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
            placeholder="Search execution ID, workflow, trigger..."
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
          {["all", "running", "completed", "failed", "retrying"].map((status) => (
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
        {filteredExecutions.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-350 dark:text-slate-650" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Executions Found</h4>
            <p className="text-xs text-slate-400 max-w-xs">
              No executions matched your search terms or filter configurations.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto text-xs">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
                  <th className="py-3 px-4">Run Reference</th>
                  <th className="py-3 px-4">Workflow Name</th>
                  <th className="py-3 px-4">Trigger Event</th>
                  <th className="py-3 px-4">Trace details</th>
                  <th className="py-3 px-4 font-mono">Timestamp</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 dark:divide-slate-850">
                {filteredExecutions.map((exec) => (
                  <tr
                    key={exec.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors font-medium"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-250">
                      {exec.id}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-200">
                      {exec.workflowName}
                    </td>
                    <td className="py-3 px-4 text-blue-600 dark:text-blue-400 font-bold uppercase text-[9px] tracking-wide">
                      {exec.triggeredBy}
                    </td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate" title={exec.details}>
                      {exec.details}
                    </td>
                    <td className="py-3 px-4 text-slate-450 text-[10px] font-mono">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {exec.startedTime}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase border tracking-wider ${
                          exec.status === "completed"
                            ? "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50"
                            : exec.status === "running"
                            ? "bg-blue-55/10 text-blue-600 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/50 animate-pulse"
                            : exec.status === "retrying"
                            ? "bg-amber-55/10 text-amber-600 border-amber-250 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/50"
                            : "bg-rose-55/10 text-rose-600 border-rose-200 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/50"
                        }`}
                      >
                        {exec.status === "completed" ? (
                          <CheckCircle className="w-3 h-3 text-emerald-500" />
                        ) : exec.status === "failed" ? (
                          <XCircle className="w-3 h-3 text-rose-500" />
                        ) : exec.status === "running" ? (
                          <RefreshCw className="w-3 h-3 text-blue-500 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3 h-3 text-amber-500" />
                        )}
                        {exec.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {exec.status === "failed" && (
                        <button
                          onClick={() => handleRetryManual(exec.id)}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-500 transition-colors"
                          title="Retry Workflow Run"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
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
  )
}
