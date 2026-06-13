"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import MaintenanceTable from "@/components/inventory/MaintenanceTable"
import MaintenanceCard from "@/components/inventory/MaintenanceCard"
import { useMaintenanceStore } from "@/infrastructure/store/maintenance-store"
import { ChevronLeft, Grid, List } from "lucide-react"

export default function MaintenanceBoardPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { tickets } = useMaintenanceStore()
  const [viewMode, setViewMode] = useState<"table" | "cards">("table")

  const unresolvedTickets = tickets.filter(t => t.status !== "resolved")

  return (
    <PageContainer
      title="Maintenance & Repairs Board"
      description="Track room issues, assign technician tasks, and audit resolve statuses history."
      action={
        <div className="flex gap-2">
          {/* Back to inventory */}
          <Link
            href={`/${locale}/inventory`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Inventory Console
          </Link>

          {/* Toggle view mode */}
          <button
            onClick={() => setViewMode(prev => prev === "table" ? "cards" : "table")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            {viewMode === "table" ? <Grid className="w-3.5 h-3.5" /> : <List className="w-3.5 h-3.5" />}
            {viewMode === "table" ? "Card Layout" : "Table Layout"}
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Statistics info */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900/30 rounded-xl border flex justify-between items-center text-xs font-semibold text-left">
          <div>
            <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Unresolved Issues</span>
            <div className="text-lg font-black text-slate-800 dark:text-slate-200">{unresolvedTickets.length} active tickets</div>
          </div>
          <span className="text-[9px] font-bold text-slate-400 uppercase bg-slate-100 dark:bg-slate-900 border px-2.5 py-0.5 rounded">
            Engineering Sync Active
          </span>
        </div>

        {/* View mode render */}
        {viewMode === "table" ? (
          <MaintenanceTable />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {unresolvedTickets.length === 0 ? (
              <div className="col-span-3 text-center py-12 text-slate-400 text-xs select-none">
                No active maintenance tickets found.
              </div>
            ) : (
              unresolvedTickets.map((t) => (
                <MaintenanceCard key={t.id} ticket={t} />
              ))
            )}
          </div>
        )}
      </div>
    </PageContainer>
  )
}
