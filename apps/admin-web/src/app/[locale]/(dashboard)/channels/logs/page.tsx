"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import SyncTable from "@/components/channels/SyncTable"
import SyncTimeline from "@/components/channels/SyncTimeline"

export default function SynchronizationHistoryLogsPage() {
  return (
    <PageContainer
      title="Synchronization Logs"
      description="Inspect chronological logs of room inventory allocations, rate plan pushes, and API transactional responses."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left column: Sync history */}
        <div className="lg:col-span-2">
          <SyncTable />
        </div>

        {/* Right column: Stepper pipeline */}
        <div className="lg:col-span-1">
          <SyncTimeline />
        </div>
      </div>
    </PageContainer>
  )
}
