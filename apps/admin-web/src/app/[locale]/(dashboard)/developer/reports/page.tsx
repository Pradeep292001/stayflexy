"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import KPICard from "@/components/analytics/KPICard"
import { useDeveloperStore } from "@/infrastructure/store/developer-store"
import { Button } from "@smartflexi/shared-design-system"
import { FileDown, Calendar, CheckCircle, Flame, BarChart3, PieChart } from "lucide-react"

export default function DeveloperStatisticsReportsPage() {
  const { dailyRequestCount, averageLatencyMs, successRate } = useDeveloperStore()
  const [timeRange, setTimeRange] = useState("30")

  // Contribution splits
  const methodSplits = [
    { name: "GET Requests", percentage: 70, count: Math.round(dailyRequestCount * 0.70), color: "bg-blue-500" },
    { name: "POST Requests", percentage: 22, count: Math.round(dailyRequestCount * 0.22), color: "bg-emerald-500" },
    { name: "PUT Requests", percentage: 6, count: Math.round(dailyRequestCount * 0.06), color: "bg-purple-500" },
    { name: "DELETE Requests", percentage: 2, count: Math.round(dailyRequestCount * 0.02), color: "bg-amber-500" }
  ]

  return (
    <PageContainer
      title="API Statistics Reports"
      description="Inspect consolidated API request volumes, response latency distributions, and export data records."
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
            onClick={() => alert("API statistics exported in CSV.")}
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
          <KPICard title="Total Request Count" value={dailyRequestCount} icon={CheckCircle} />
          <KPICard title="Avg Latency Response" value={`${averageLatencyMs}ms`} icon={Flame} />
          <KPICard title="Operational Success" value={`${successRate}%`} icon={CheckCircle} />
          <KPICard title="Active Integrations" value="12 API Keys" icon={BarChart3} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Method splits */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-808 space-y-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1.5">
              <PieChart className="w-4 h-4 text-blue-500" />
              API HTTP Method splits
            </h3>

            <div className="space-y-4">
              {methodSplits.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-350">
                    <span>{item.name}</span>
                    <span>
                      {item.count.toLocaleString()} ({item.percentage}%)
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

          {/* SLA summary */}
          <div className="lg:col-span-1 p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1">
              <CheckCircle className="w-4 h-4 text-blue-500" />
              SLA Compliance Audits
            </h4>
            <p className="text-[11px] text-slate-450 leading-relaxed font-medium">
              API connections metrics report 99.9% uptime compliance this month. Throttled requests quota is within expected sandbox safety indexes.
            </p>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
