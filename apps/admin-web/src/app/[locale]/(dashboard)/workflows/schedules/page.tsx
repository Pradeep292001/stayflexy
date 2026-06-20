"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import ScheduleTable from "@/components/workflows/ScheduleTable"
import KPICard from "@/components/analytics/KPICard"
import { useScheduleStore } from "@/infrastructure/store/schedule-store"
import { Calendar, Clock, AlertCircle } from "lucide-react"

export default function AutomationSchedulesPage() {
  const { schedules } = useScheduleStore()

  // Stats
  const totalCount = schedules.length
  const activeCount = schedules.filter((s) => s.isActive).length
  const pausedCount = schedules.filter((s) => !s.isActive).length

  return (
    <PageContainer
      title="Cron Schedules"
      description="Configure recurring hotel operations reports, night-audits, or housekeeping dispatch schedules."
    >
      <div className="space-y-6">
        {/* KPI metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <KPICard title="Total Cron Schedules" value={totalCount} icon={Calendar} />
          <KPICard title="Running Schedules" value={activeCount} icon={Clock} />
          <KPICard title="Paused Schedules" value={pausedCount} icon={AlertCircle} />
        </div>

        {/* Schedule Table */}
        <ScheduleTable />
      </div>
    </PageContainer>
  )
}
