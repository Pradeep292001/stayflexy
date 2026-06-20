"use client"

import React from "react"
import { WebhookEndpoint } from "@/infrastructure/store/webhook-store"

interface WebhookStatusBadgeProps {
  status: WebhookEndpoint["status"]
}

export default function WebhookStatusBadge({ status }: WebhookStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border tracking-wider ${
        status === "active"
          ? "text-emerald-600 bg-emerald-55/10 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50"
          : "text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700"
      }`}
    >
      {status === "active" ? "Active Dispatching" : "Paused Endpoint"}
    </span>
  )
}
