"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import PaymentTable from "@/components/billing/PaymentTable"
import KPICard from "@/components/analytics/KPICard"
import { usePaymentStore } from "@/infrastructure/store/payment-store"
import { CreditCard, DollarSign, Activity, AlertCircle } from "lucide-react"

export default function PaymentsLedgerPage() {
  const { payments } = usePaymentStore()

  // Calculate statistics
  const totalCount = payments.length
  const completedPayments = payments.filter((p) => p.status === "completed")
  const totalAmount = completedPayments.reduce((acc, p) => acc + p.amount, 0)
  
  const cardPayments = completedPayments.filter((p) => p.paymentMethod === "card")
  const totalCardAmount = cardPayments.reduce((acc, p) => acc + p.amount, 0)

  const failedCount = payments.filter((p) => p.status === "failed").length

  return (
    <PageContainer
      title="Payments Ledger"
      description="Inspect credit card routing, review manual hotel receipts, check transaction references, and audit terminal responses."
    >
      <div className="space-y-6">
        {/* KPI Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Total Transactions" value={totalCount} icon={Activity} />
          <KPICard title="Settled Amount" value={totalAmount} isCurrency icon={DollarSign} />
          <KPICard title="Card Billings" value={totalCardAmount} isCurrency icon={CreditCard} />
          <KPICard title="Failed Routing" value={failedCount} icon={AlertCircle} />
        </div>

        {/* Payments Table */}
        <PaymentTable />
      </div>
    </PageContainer>
  )
}
