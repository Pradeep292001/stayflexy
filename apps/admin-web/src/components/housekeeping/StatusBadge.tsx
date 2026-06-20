import React from "react"
import { HousekeepingTask } from "@/infrastructure/store/task-store"

interface StatusBadgeProps {
  status: HousekeepingTask["status"]
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const styles: Record<HousekeepingTask["status"], string> = {
    pending: "text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700",
    assigned: "text-blue-600 bg-blue-50 dark:bg-blue-950/20 dark:text-blue-400 border-blue-200 dark:border-blue-900/50",
    in_progress: "text-amber-650 bg-amber-50 dark:bg-amber-950/20 dark:text-amber-400 border-amber-200 dark:border-amber-900/50",
    completed: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50",
    verified: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/20 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/50"
  }

  const labels: Record<HousekeepingTask["status"], string> = {
    pending: "Pending",
    assigned: "Assigned",
    in_progress: "In Progress",
    completed: "Completed",
    verified: "Verified & Ready"
  }

  return (
    <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase border ${styles[status]}`}>
      {labels[status]}
    </span>
  )
}
