import React from "react"
import { Invoice } from "@/infrastructure/store/invoice-store"

interface StatusBadgeProps {
  status: Invoice["status"]
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const styles: Record<Invoice["status"], string> = {
    draft: "text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700",
    pending: "text-amber-600 bg-amber-55/10 dark:bg-amber-950/20 dark:text-amber-400 border-amber-200 dark:border-amber-900/50",
    paid: "text-emerald-600 bg-emerald-55/10 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50",
    overdue: "text-rose-600 bg-rose-55/10 dark:bg-rose-950/20 dark:text-rose-400 border-rose-200 dark:border-rose-900/50",
    cancelled: "text-slate-400 bg-slate-100 dark:bg-slate-850 dark:text-slate-500 border-slate-200 dark:border-slate-850"
  }

  const labels: Record<Invoice["status"], string> = {
    draft: "Draft",
    pending: "Awaiting Payment",
    paid: "Settled Paid",
    overdue: "Overdue Credit",
    cancelled: "Cancelled"
  }

  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase border tracking-wider ${styles[status]}`}>
      {labels[status]}
    </span>
  )
}
