"use client"

import React from "react"
import { OTAProvider } from "@/infrastructure/store/provider-store"

interface ProviderStatusBadgeProps {
  status: OTAProvider["connectionStatus"]
}

export default function ProviderStatusBadge({ status }: ProviderStatusBadgeProps) {
  const styles: Record<OTAProvider["connectionStatus"], string> = {
    connected: "text-emerald-600 bg-emerald-55/10 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-250 dark:border-emerald-900/50",
    disconnected: "text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700",
    connecting: "text-amber-600 bg-amber-55/10 dark:bg-amber-950/20 dark:text-amber-400 border-amber-250 dark:border-amber-900/50"
  }

  const labels: Record<OTAProvider["connectionStatus"], string> = {
    connected: "Online Connected",
    disconnected: "Offline Paused",
    connecting: "Connecting Sync..."
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border tracking-wider ${styles[status]}`}>
      {labels[status]}
    </span>
  )
}
