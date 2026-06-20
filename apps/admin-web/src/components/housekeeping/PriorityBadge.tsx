import React from "react"

interface PriorityBadgeProps {
  priority: "low" | "medium" | "high" | "urgent"
}

export default function PriorityBadge({ priority }: PriorityBadgeProps) {
  const styles = {
    low: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    medium: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    high: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
    urgent: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 animate-pulse"
  }

  return (
    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide ${styles[priority]}`}>
      {priority}
    </span>
  )
}
