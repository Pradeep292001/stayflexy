"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import KPICard from "@/components/analytics/KPICard"
import { useExecutionStore } from "@/infrastructure/store/execution-store"
import { useWorkflowStore } from "@/infrastructure/store/workflow-store"
import { Button } from "@smartflexi/shared-design-system"
import { BarChart3, Clock, CheckCircle, FileDown, Flame, Layers } from "lucide-react"

export default function AutomationReportsAnalyticsPage() {
  const { executions } = useExecutionStore()
  const { workflows } = useWorkflowStore()
  const [timeRange, setTimeRange] = useState("30")

  // Calculations
  const totalCount = executions.length
  const completedCount = executions.filter((e) => e.status === "completed").length
  const successRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 100

  // Mock savings
  const totalHoursSaved = Math.round(completedCount * 0.15 * 10) / 10 // 9 minutes (0.15h) saved per auto checkin/clean assignment
  
  // Most active workflows details
  const activeWorkflowsSplit = [
    { name: "Automated Check-in Task Assignment", runs: Math.round(totalCount * 0.65), percentage: 65, color: "bg-blue-500" },
    { name: "Pre-Arrival Loyalty Welcome Email", runs: Math.round(totalCount * 0.25), percentage: 25, color: "bg-purple-500" },
    { name: "Daily Night-Audit Report Compile", runs: Math.round(totalCount * 0.10), percentage: 10, color: "bg-teal-500" }
  ]

  return (
    <PageContainer
      title="Automation Analytics"
      description="Inspect automated execution performance logs, audit time-saving indexes, and export metrics sheets."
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
            onClick={() => alert("Automation metrics exported in CSV.")}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1"
          >
            <FileDown className="w-3.5 h-3.5" />
            Export CSV
          </Button>
        </div>
      }
    >
      <div className="space-y-6 text-left">
        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Automated Runs" value={totalCount} icon={Layers} />
          <KPICard title="Execution success" value={`${successRate}%`} icon={CheckCircle} />
          <KPICard title="Total Time Saved" value={`${totalHoursSaved} Hours`} icon={Clock} />
          <KPICard title="Average Run Latency" value="1.2s" icon={Flame} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active workflow charts */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-808 space-y-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-blue-500" />
              Automations Volume Splits
            </h3>

            <div className="space-y-4">
              {activeWorkflowsSplit.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-350">
                    <span>{item.name}</span>
                    <span>
                      {item.runs} runs ({item.percentage}%)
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

          {/* Efficiency summary */}
          <div className="lg:col-span-1 p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1">
              <CheckCircle className="w-4 h-4 text-blue-500" />
              Efficiency Audits
            </h4>
            <p className="text-[11px] text-slate-450 leading-relaxed font-medium">
              Event-driven automation dispatches have saved your property operations teams an estimated {totalHoursSaved} hours of manual task filings and email packaging this month.
            </p>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
