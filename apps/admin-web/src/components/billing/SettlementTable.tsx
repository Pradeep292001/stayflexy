"use client"

import React, { useState } from "react"
import { useBillingStore, SettlementRecord } from "@/infrastructure/store/billing-store"
import { usePaymentStore } from "@/infrastructure/store/payment-store"
import { Card, CardHeader, CardTitle, CardContent, Button } from "@smartflexi/shared-design-system"
import { FileCheck, Sparkles, CheckCircle2, ShieldAlert, UserCheck } from "lucide-react"

export default function SettlementTable() {
  const { settlements, addSettlement } = useBillingStore()
  const { payments } = usePaymentStore()
  const [isAuditing, setIsAuditing] = useState(false)

  const handleRunReconciliation = () => {
    setIsAuditing(true)

    // Calculate sum of payments for today
    const totalPayments = payments
      .filter((p) => p.status === "completed")
      .reduce((a, c) => a + c.amount, 0)
    
    // Custom mock refunds total
    const totalRefunds = 40

    setTimeout(() => {
      const record: SettlementRecord = {
        id: "SET-" + Math.floor(6000 + Math.random() * 1000),
        date: new Date().toISOString().slice(0, 10),
        totalPayments,
        totalRefunds,
        reconciled: true,
        settledBy: "Finance Auditor (Session)"
      }

      addSettlement(record)
      setIsAuditing(false)
      alert(`Daily reconciliation settled! Total payments: $${totalPayments}, refunds: $${totalRefunds}.`)
    }, 1200)
  }

  return (
    <div className="space-y-6">
      {/* Header action panel */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-left">
        <div className="space-y-0.5">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-100 flex items-center gap-1.5">
            <FileCheck className="w-4 h-4 text-blue-500" />
            Audit Ledger Settlement
          </h3>
          <p className="text-[10px] text-slate-450 max-w-sm">
            Auditing runs a verification check across today's transaction logs and creates a reconciled journal record.
          </p>
        </div>
        <Button
          onClick={handleRunReconciliation}
          disabled={isAuditing}
          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold py-2 flex items-center gap-1"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {isAuditing ? "Auditing Ledger..." : "Run Reconciliation"}
        </Button>
      </div>

      {/* Settlements List Table */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden text-left">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
              <th className="py-3 px-4">Settlement ID</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4 text-right">Captured Payments</th>
              <th className="py-3 px-4 text-right">Settled Refunds</th>
              <th className="py-3 px-4">Auditor</th>
              <th className="py-3 px-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-150 dark:divide-slate-850 text-xs">
            {settlements.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  No historical settlements records logged.
                </td>
              </tr>
            ) : (
              settlements.map((record) => (
                <tr
                  key={record.id}
                  className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors"
                >
                  <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                    {record.id}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-550 dark:text-slate-400">
                    {record.date}
                  </td>
                  <td className="py-3 px-4 text-right font-extrabold text-slate-850 dark:text-slate-250">
                    ${record.totalPayments.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right text-rose-500 font-bold">
                    -${record.totalRefunds.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-slate-500 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                    {record.settledBy}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase border tracking-wider ${
                        record.reconciled
                          ? "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50"
                          : "bg-amber-55/10 text-amber-600 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/50"
                      }`}
                    >
                      {record.reconciled ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <ShieldAlert className="w-3 h-3 text-amber-500" />
                      )}
                      {record.reconciled ? "Reconciled" : "Pending Check"}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
