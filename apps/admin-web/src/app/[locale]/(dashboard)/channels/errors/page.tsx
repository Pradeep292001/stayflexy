"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import ErrorTable from "@/components/channels/ErrorTable"
import HealthIndicator from "@/components/channels/HealthIndicator"
import { useProviderStore } from "@/infrastructure/store/provider-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { AlertCircle, ShieldAlert } from "lucide-react"

export default function OutagesErrorsPage() {
  const { providers } = useProviderStore()

  return (
    <PageContainer
      title="Sync Failures & Outages"
      description="Inspect API synchronization timeouts, audit overbooking allotment duplication warning flags, and retry failed channel requests."
    >
      <div className="space-y-6 text-left">
        {/* Provider Health Summaries Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {providers.map((p) => (
            <Card key={p.id} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808">
              <CardContent className="p-3.5 space-y-2">
                <span className="block text-[8px] font-black uppercase text-slate-400 tracking-wider">
                  {p.name}
                </span>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-slate-500 font-mono capitalize">
                    {p.connectionStatus}
                  </span>
                  <HealthIndicator health={p.health} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Error Table Component */}
        <ErrorTable />
      </div>
    </PageContainer>
  )
}
