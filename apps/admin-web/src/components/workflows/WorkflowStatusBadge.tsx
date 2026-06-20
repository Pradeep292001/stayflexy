"use client"

import React from "react"

interface WorkflowStatusBadgeProps {
  isActive: boolean
}

export default function WorkflowStatusBadge({ isActive }: WorkflowStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase border tracking-wider ${
        isActive
          ? "text-emerald-600 bg-emerald-55/10 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50"
          : "text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700"
      }`}
    >
      {isActive ? "Active Live" : "Paused Manual"}
    </span>
  )
}
