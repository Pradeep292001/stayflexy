"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import ExecutionTable from "@/components/workflows/ExecutionTable"
import KPICard from "@/components/analytics/KPICard"
import { useExecutionStore } from "@/infrastructure/store/execution-store"
import { Activity, CheckCircle2, AlertOctagon, RefreshCw } from "lucide-react"

export default function ExecutionsMonitoringPage() {
  const { executions } = useExecutionStore()

  // Stats
  const totalCount = executions.length
  const completedCount = executions.filter((e) => e.status === "completed").length
  const failedCount = executions.filter((e) => e.status === "failed").length
  const retryingCount = executions.filter((e) => e.status === "retrying").length

  return (
    <PageContainer
      title="Executions Monitor"
      description="Inspect automated executions history log, check run details, and manually retry failed automation dispatches."
    >
      <div className="space-y-6">
        {/* Run metrics summaries */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Total Executions" value={totalCount} icon={Activity} />
          <KPICard title="Completed Runs" value={completedCount} icon={CheckCircle2} />
          <KPICard title="Failed Runs" value={failedCount} icon={AlertOctagon} />
          <KPICard title="Retrying Queues" value={retryingCount} icon={RefreshCw} />
        </div>

        {/* Executions Table */}
        <ExecutionTable />
      </div>
    </PageContainer>
  )
}
