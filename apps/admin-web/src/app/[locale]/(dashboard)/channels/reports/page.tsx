"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import { useSyncStore } from "@/infrastructure/store/sync-store"
import { useReservationStore } from "@/infrastructure/store/reservation-store"
import { Card, CardHeader, CardTitle, CardContent, Button } from "@smartflexi/shared-design-system"
import KPICard from "@/components/analytics/KPICard"
import { BarChart3, PieChart, Calendar, FileDown, CheckCircle } from "lucide-react"

export default function ChannelStatisticsReportsPage() {
  const { syncHistory } = useSyncStore()
  const { reservations } = useReservationStore()
  const [timeRange, setTimeRange] = useState("30")

  // Calculations
  const totalSyncCount = syncHistory.length
  const completedSyncs = syncHistory.filter((s) => s.status === "completed").length
  const syncSuccessRate = totalSyncCount > 0 ? Math.round((completedSyncs / totalSyncCount) * 100) : 100

  const totalBookingsCount = reservations.length
  const failedBookings = reservations.filter((r) => r.status === "failed").length

  // Contribution splits
  const contributions = [
    { name: "Booking.com Direct", percentage: 50, bookings: 12, revenue: 4800, color: "bg-blue-500" },
    { name: "Expedia Partner", percentage: 30, bookings: 7, revenue: 2900, color: "bg-emerald-500" },
    { name: "Airbnb Listing", percentage: 15, bookings: 3, revenue: 1500, color: "bg-purple-500" },
    { name: "Hostelworld API", percentage: 5, bookings: 1, revenue: 400, color: "bg-amber-500" }
  ]

  return (
    <PageContainer
      title="OTA Reports & Analytics"
      description="Inspect OTA booking contributions, audit synchronization success logs, and export performance reports."
      action={
        <div className="flex gap-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-2.5 py-1.5 border rounded bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-808 text-xs font-bold"
          >
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last Quarter</option>
          </select>
          <Button
            onClick={() => alert("Channel reports exported in CSV.")}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1"
          >
            <FileDown className="w-3.5 h-3.5" />
            Export CSV
          </Button>
        </div>
      }
    >
      <div className="space-y-6 text-left">
        {/* KPI Summaries */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Sync Success Rate" value={`${syncSuccessRate}%`} icon={CheckCircle} />
          <KPICard title="OTA Bookings" value={totalBookingsCount} icon={Calendar} />
          <KPICard title="Failed Imports" value={failedBookings} icon={BarChart3} />
          <KPICard title="Pushed API Updates" value={totalSyncCount} icon={CheckCircle} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Revenue splits */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-808 space-y-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1.5">
              <PieChart className="w-4 h-4 text-blue-500" />
              OTA Booking Contribution Splits
            </h3>

            <div className="space-y-4">
              {contributions.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-350">
                    <span>{item.name}</span>
                    <span>
                      ${item.revenue.toLocaleString()} ({item.percentage}%)
                    </span>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full h-2 rounded bg-slate-100 dark:bg-slate-900 overflow-hidden">
                    <div className={`h-full ${item.color}`} style={{ width: `${item.percentage}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sync reliability metrics */}
          <div className="lg:col-span-1 bg-white dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-808 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1">
              <CheckCircle className="w-4 h-4 text-blue-500" />
              Sync Reliability Audits
            </h4>
            <p className="text-[11px] text-slate-450 leading-relaxed">
              API synchronizations completed successfully with zero pending retry holds. Agoda connections degraded warnings remain active in log files.
            </p>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
