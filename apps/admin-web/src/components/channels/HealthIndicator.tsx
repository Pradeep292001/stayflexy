"use client"

import React from "react"
import { OTAProvider } from "@/infrastructure/store/provider-store"
import { CheckCircle2, AlertTriangle, AlertOctagon } from "lucide-react"

interface HealthIndicatorProps {
  health: OTAProvider["health"]
}

export default function HealthIndicator({ health }: HealthIndicatorProps) {
  const styles: Record<OTAProvider["health"], { text: string; bg: string; icon: React.ComponentType<{ className?: string }> }> = {
    healthy: {
      text: "text-emerald-600 dark:text-emerald-450",
      bg: "bg-emerald-500",
      icon: CheckCircle2
    },
    degraded: {
      text: "text-amber-600 dark:text-amber-450",
      bg: "bg-amber-500",
      icon: AlertTriangle
    },
    outage: {
      text: "text-rose-600 dark:text-rose-450",
      bg: "bg-rose-500",
      icon: AlertOctagon
    }
  }

  const data = styles[health]
  const IconComponent = data.icon

  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${data.text}`}>
      <span className="relative flex h-2 w-2">
        {health !== "outage" && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${data.bg}`}></span>
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${data.bg}`}></span>
      </span>
      {health}
    </span>
  )
}
