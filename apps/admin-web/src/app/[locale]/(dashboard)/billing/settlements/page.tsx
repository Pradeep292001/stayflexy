"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import SettlementTable from "@/components/billing/SettlementTable"
import KPICard from "@/components/analytics/KPICard"
import { useBillingStore } from "@/infrastructure/store/billing-store"
import { DollarSign, Scale, UserCheck, AlertCircle } from "lucide-react"

export default function SettlementsManagementPage() {
  const { settlements } = useBillingStore()

  // Calculate statistics
  const totalSettled = settlements.length
  const totalPaymentsSum = settlements.reduce((a, c) => a + c.totalPayments, 0)
  const totalRefundsSum = settlements.reduce((a, c) => a + c.totalRefunds, 0)
  const netRevenue = totalPaymentsSum - totalRefundsSum

  return (
    <PageContainer
      title="Settlements & Reconciliation"
      description="Inspect auditor daily ledger summaries, view reconciliation check logs, check transaction statistics, and close books."
    >
      <div className="space-y-6">
        {/* Statistics metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Settlement Journals" value={totalSettled} icon={Scale} />
          <KPICard title="Total Settled Payments" value={totalPaymentsSum} isCurrency icon={DollarSign} />
          <KPICard title="Total Settled Refunds" value={totalRefundsSum} isCurrency icon={AlertCircle} />
          <KPICard title="Net Reconciled Cash" value={netRevenue} isCurrency icon={UserCheck} />
        </div>

        {/* Settlement Table */}
        <SettlementTable />
      </div>
    </PageContainer>
  )
}
