"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import ChannelMappingTable from "@/components/channels/ChannelMappingTable"
import { AlertCircle } from "lucide-react"

export default function RoomMappingsPage() {
  return (
    <PageContainer
      title="Room Mappings"
      description="Connect your physical room types to remote OTA channels listings IDs, check occupancy rules, and audit validation alerts."
    >
      <div className="space-y-6">
        {/* Helper Note Banner */}
        <div className="p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30 flex items-start gap-3 text-left text-xs">
          <AlertCircle className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
          <div className="space-y-1 text-slate-700 dark:text-slate-350">
            <h4 className="font-bold">Configuration Mapping Guidelines</h4>
            <p className="leading-relaxed text-[11px] text-slate-500">
              Ensure that remote OTA Room IDs exactly match listing codes generated inside the Expedia Partner Central or Booking.com extranet dashboard. Mismatched listing codes cause reservation import errors.
            </p>
          </div>
        </div>

        {/* Mappings Table */}
        <ChannelMappingTable />
      </div>
    </PageContainer>
  )
}
