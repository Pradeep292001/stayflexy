"use client"

import React, { useState } from "react"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { Download, FileText, CheckCircle, RefreshCw } from "lucide-react"

interface ExportModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function ExportModal({ isOpen, onClose }: ExportModalProps) {
  const [format, setFormat] = useState<"csv" | "xlsx" | "pdf">("csv")
  const [reportType, setReportType] = useState("revenue")
  const [isExporting, setIsExporting] = useState(false)
  const [progress, setProgress] = useState(0)

  if (!isOpen) return null

  const handleExportSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsExporting(true)
    setProgress(10)

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval)
          setTimeout(() => {
            setIsExporting(false)
            setProgress(0)
            alert(`Success: Report exported successfully in ${format.toUpperCase()} format!`)
            onClose()
          }, 300)
          return 100
        }
        return prev + 30
      })
    }, 200)
  }

  return (
    <div className="fixed inset-0 bg-black/55 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-950 rounded-xl border max-w-md w-full p-5 shadow-xl space-y-4 text-left">
        <div className="flex justify-between items-center pb-2 border-b">
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Download className="w-4 h-4 text-blue-500" />
            Export Analytics Reports
          </h4>
          <button onClick={onClose} className="text-xs text-slate-400 hover:text-slate-650" disabled={isExporting}>✕</button>
        </div>

        {isExporting ? (
          <div className="py-8 text-center space-y-4 animate-in fade-in duration-200">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Generating report...</span>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 max-w-[200px] mx-auto overflow-hidden">
                <div className="bg-blue-600 h-2 rounded-full transition-all duration-200" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleExportSubmit} className="space-y-4">
            {/* Format choice */}
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase">Export Format</label>
              <div className="grid grid-cols-3 gap-2 mt-1">
                {(["csv", "xlsx", "pdf"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`py-2 text-xs font-bold rounded border flex flex-col items-center justify-center gap-1 uppercase transition-colors ${
                      format === fmt
                        ? "bg-blue-500/10 border-blue-500 text-blue-600"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900"
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    {fmt === "xlsx" ? "Excel" : fmt}
                  </button>
                ))}
              </div>
            </div>

            {/* Report selection */}
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase">Select Target Report</label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
              >
                <option value="revenue">Revenue & Billing Ledger</option>
                <option value="occupancy">Occupancy & Room Utilization</option>
                <option value="channels">Distribution Channels Splits</option>
                <option value="forecasts">Dynamic Occupancy Forecasts</option>
              </select>
            </div>

            {/* Date limits */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[9px] font-bold text-slate-400 uppercase">Start Date</label>
                <input
                  type="date"
                  required
                  defaultValue="2026-06-01"
                  className="w-full mt-1 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-slate-400 uppercase">End Date</label>
                <input
                  type="date"
                  required
                  defaultValue="2026-06-30"
                  className="w-full mt-1 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-2 pt-2 border-t">
              <Button type="button" variant="outline" className="w-1/2 text-xs" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" className="w-1/2 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold">
                Download Report
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
