"use client"

import React from "react"
import { Invoice } from "@/infrastructure/store/invoice-store"
import { CheckCircle2, Clock, ShieldAlert, Award, FileSpreadsheet } from "lucide-react"

interface PaymentTimelineProps {
  invoice: Invoice
}

export default function PaymentTimeline({ invoice }: PaymentTimelineProps) {
  const steps = [
    {
      title: "Invoice Draft Created",
      desc: `Invoice details initialized under draft state. ID: ${invoice.id}`,
      date: invoice.createdDate,
      isCompleted: true,
      icon: FileSpreadsheet,
      color: "text-blue-500 border-blue-500 bg-blue-500/10"
    },
    {
      title: "Sent to Guest / Pending Verification",
      desc: "Sent to guest email for digital payment approval or front-desk check.",
      date: invoice.createdDate,
      isCompleted: invoice.status !== "draft",
      icon: Clock,
      color: invoice.status !== "draft" ? "text-amber-500 border-amber-500 bg-amber-500/10" : "text-slate-300 border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
    },
    {
      title: "Payment Captured",
      desc: invoice.status === "paid" ? "Payment received successfully. Ledger balances cleared." : "Awaiting guest check clearance.",
      date: invoice.status === "paid" ? new Date().toISOString().slice(0, 10) + " (Sync)" : "",
      isCompleted: invoice.status === "paid",
      icon: CheckCircle2,
      color: invoice.status === "paid" ? "text-emerald-500 border-emerald-500 bg-emerald-500/10" : "text-slate-300 border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
    },
    {
      title: "Audited & Settled",
      desc: invoice.status === "paid" ? "Reconciled under daily financial settlements." : "Pending invoice settlement.",
      date: invoice.status === "paid" ? new Date().toISOString().slice(0, 10) + " (Sync)" : "",
      isCompleted: invoice.status === "paid",
      icon: Award,
      color: invoice.status === "paid" ? "text-indigo-500 border-indigo-500 bg-indigo-500/10" : "text-slate-300 border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
    }
  ]

  return (
    <div className="bg-white dark:bg-slate-950 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-left">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-5 flex items-center gap-2">
        <Clock className="w-4 h-4 text-blue-500" />
        Billing & Payment Timeline
      </h3>

      <div className="relative border-l border-slate-150 dark:border-slate-800 ml-3 pl-6 space-y-6">
        {steps.map((step, idx) => {
          const IconComponent = step.icon
          return (
            <div key={idx} className="relative">
              {/* Stepper Dot Icon */}
              <span className={`absolute -left-[37px] top-0.5 w-6.5 h-6.5 rounded-full border-2 flex items-center justify-center transition-all ${
                step.isCompleted ? "scale-100" : "scale-90 opacity-60"
              } ${step.color}`}>
                <IconComponent className="w-3.5 h-3.5" />
              </span>

              {/* Step info */}
              <div className="space-y-1">
                <div className="flex justify-between items-center gap-4">
                  <h4 className={`text-xs font-bold ${
                    step.isCompleted ? "text-slate-800 dark:text-slate-100" : "text-slate-400 dark:text-slate-600"
                  }`}>
                    {step.title}
                  </h4>
                  {step.date && (
                    <span className="text-[9px] font-mono font-medium text-slate-400 bg-slate-100 dark:bg-slate-900 px-1.5 py-0.5 rounded">
                      {step.date}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-450 leading-relaxed max-w-md">
                  {step.desc}
                </p>
              </div>
            </div>
          )
        })}

        {invoice.status === "cancelled" && (
          <div className="relative">
            <span className="absolute -left-[37px] top-0.5 w-6.5 h-6.5 rounded-full border-2 flex items-center justify-center text-rose-500 border-rose-500 bg-rose-500/10">
              <ShieldAlert className="w-3.5 h-3.5" />
            </span>
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-rose-600 dark:text-rose-450">
                Invoice Cancelled
              </h4>
              <p className="text-[10px] text-slate-450 leading-relaxed max-w-md">
                This invoice has been voided and marked as cancelled. No further payment collections are permitted.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
