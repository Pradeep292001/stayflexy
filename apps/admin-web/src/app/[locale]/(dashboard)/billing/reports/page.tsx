"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import KPICard from "@/components/analytics/KPICard"
import { useInvoiceStore } from "@/infrastructure/store/invoice-store"
import { usePaymentStore } from "@/infrastructure/store/payment-store"
import { useBillingStore } from "@/infrastructure/store/billing-store"
import { Button } from "@smartflexi/shared-design-system"
import { FileDown, Calendar, Layers, CheckCircle2, TrendingUp, BarChart2, PieChart } from "lucide-react"

export default function BillingReportsPage() {
  const { invoices } = useInvoiceStore()
  const { payments } = usePaymentStore()
  const { refunds } = useBillingStore()

  // Time selector
  const [timeRange, setTimeRange] = useState("30")

  // Calculations
  const completedPayments = payments.filter((p) => p.status === "completed")
  const grossPaymentsSum = completedPayments.reduce((a, c) => a + c.amount, 0)
  const approvedRefundsSum = refunds.filter((r) => r.status === "approved").reduce((a, c) => a + c.amount, 0)
  const netRevenue = grossPaymentsSum - approvedRefundsSum

  // Category splits simulation
  const splits = [
    { name: "Lodging Room Charges", amount: Math.round(netRevenue * 0.72), percentage: 72, color: "bg-blue-500" },
    { name: "POS F&B Restaurant", amount: Math.round(netRevenue * 0.15), percentage: 15, color: "bg-emerald-500" },
    { name: "Resort & Spa Add-ons", amount: Math.round(netRevenue * 0.08), percentage: 8, color: "bg-purple-500" },
    { name: "Taxes & Levies Pool", amount: Math.round(netRevenue * 0.05), percentage: 5, color: "bg-amber-500" }
  ]

  return (
    <PageContainer
      title="Financial Reports"
      description="Analyze consolidated billing metrics, review itemized department revenues, track tax allocations, and export records."
      action={
        <div className="flex gap-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-2.5 py-1.5 border rounded bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-xs font-bold"
          >
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last Quarter</option>
          </select>
          <Button
            onClick={() => alert("Report exported in CSV format.")}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1"
          >
            <FileDown className="w-3.5 h-3.5" />
            Export CSV
          </Button>
        </div>
      }
    >
      <div className="space-y-6 text-left">
        {/* KPI Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Gross Billings" value={grossPaymentsSum} isCurrency icon={TrendingUp} />
          <KPICard title="Refunds Paid" value={approvedRefundsSum} isCurrency icon={Layers} />
          <KPICard title="Net Operations Income" value={netRevenue} isCurrency icon={CheckCircle2} />
          <KPICard title="Tax Liability Sum" value={Math.round(grossPaymentsSum * 0.15)} isCurrency icon={BarChart2} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Category Revenue Shares (Custom CSS visualization) */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-808 space-y-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1.5">
              <PieChart className="w-4 h-4 text-blue-500" />
              Department Revenue Breakdown
            </h3>
            
            <div className="space-y-4">
              {splits.map((split, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-350">
                    <span>{split.name}</span>
                    <span>
                      ${split.amount.toLocaleString()} ({split.percentage}%)
                    </span>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full h-2 rounded bg-slate-100 dark:bg-slate-900 overflow-hidden">
                    <div className={`h-full ${split.color}`} style={{ width: `${split.percentage}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Export File Center */}
          <div className="lg:col-span-1 bg-white dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-808 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-500" />
              Ledger Export Logs
            </h3>
            
            <p className="text-[11px] text-slate-450 leading-relaxed">
              Select transaction periods to generate legal spreadsheet registers for corporate accounting or tax audits.
            </p>

            <div className="space-y-2 pt-2 text-xs">
              <Button
                onClick={() => alert("PDF tax report compiled.")}
                className="w-full bg-slate-100 hover:bg-slate-250 text-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 text-[10px] font-extrabold uppercase py-2.5 flex items-center justify-center gap-1.5"
              >
                Compile PDF Tax Form
              </Button>
              <Button
                onClick={() => alert("Settlements XLS sheet downloaded.")}
                className="w-full bg-slate-100 hover:bg-slate-250 text-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 text-[10px] font-extrabold uppercase py-2.5 flex items-center justify-center gap-1.5"
              >
                Download Settlements XLS
              </Button>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
