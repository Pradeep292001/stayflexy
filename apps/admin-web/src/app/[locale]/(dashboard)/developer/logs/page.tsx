"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import LogTable from "@/components/developer/LogTable"
import KPICard from "@/components/analytics/KPICard"
import { useDeveloperStore } from "@/infrastructure/store/developer-store"
import { Code, Activity, CheckCircle, Clock } from "lucide-react"

export default function LogsTelemetryPage() {
  const { dailyRequestCount, averageLatencyMs, successRate } = useDeveloperStore()

  return (
    <PageContainer
      title="API Requests logs"
      description="Inspect chronological REST requests, audit response status codes, check ip allocations, and review latency times."
    >
      <div className="space-y-6">
        {/* KPI metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Total Daily Requests" value={dailyRequestCount} icon={Code} />
          <KPICard title="Avg Latency Response" value={`${averageLatencyMs}ms`} icon={Clock} />
          <KPICard title="Operations Success" value={`${successRate}%`} icon={CheckCircle} />
          <KPICard title="Failure Rate Index" value={`${(100 - successRate).toFixed(1)}%`} icon={Activity} />
        </div>

        {/* Request Logs Table */}
        <LogTable />
      </div>
    </PageContainer>
  )
}
