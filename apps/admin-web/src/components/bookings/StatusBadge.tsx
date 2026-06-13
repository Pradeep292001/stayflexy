"use client"

import React from "react"

interface StatusBadgeProps {
  status: "CONFIRMED" | "CHECKED_IN" | "CHECKED_OUT" | "CANCELLED" | "PAID" | "PARTIAL" | "UNPAID"
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const styles: Record<StatusBadgeProps["status"], string> = {
    CONFIRMED: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60",
    CHECKED_IN: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60",
    CHECKED_OUT: "bg-slate-50 text-slate-700 dark:bg-slate-900/60 dark:text-slate-400 border border-slate-200 dark:border-slate-800",
    CANCELLED: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-900/60",
    PAID: "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400 border border-green-200 dark:border-green-900/60",
    PARTIAL: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-900/60",
    UNPAID: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60"
  }

  const label = status.replace("_", " ")

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase ${styles[status]}`}>
      {label}
    </span>
  )
}
