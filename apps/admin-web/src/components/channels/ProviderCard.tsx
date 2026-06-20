"use client"

import React from "react"
import { OTAProvider, useProviderStore } from "@/infrastructure/store/provider-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { RefreshCw, Play, Pause, AlertCircle, Calendar } from "lucide-react"
import ProviderStatusBadge from "./ProviderStatusBadge"
import HealthIndicator from "./HealthIndicator"

interface ProviderCardProps {
  provider: OTAProvider
}

export default function ProviderCard({ provider }: ProviderCardProps) {
  const { toggleConnection, triggerManualSync } = useProviderStore()

  const handleSync = (e: React.MouseEvent) => {
    e.stopPropagation()
    triggerManualSync(provider.id)
  }

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    toggleConnection(provider.id)
  }

  return (
    <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 hover:shadow-md transition-all text-left group">
      <CardContent className="p-5 space-y-4">
        {/* Header: Name, Logo & Health */}
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
              {provider.name}
            </h3>
            <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">
              OTA API Channel
            </span>
          </div>
          <HealthIndicator health={provider.health} />
        </div>

        {/* Status badges */}
        <div className="flex flex-wrap items-center gap-2 py-1">
          <ProviderStatusBadge status={provider.connectionStatus} />
          <span
            className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border tracking-wider ${
              provider.syncStatus === "synced"
                ? "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50"
                : provider.syncStatus === "syncing"
                ? "bg-amber-55/10 text-amber-600 border-amber-250 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/50 animate-pulse"
                : "bg-rose-55/10 text-rose-600 border-rose-200 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/50"
            }`}
          >
            Sync: {provider.syncStatus}
          </span>
        </div>

        {/* Last sync info */}
        <div className="flex items-center gap-1.5 text-[10px] text-slate-450">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>Last Sync: {provider.lastSync}</span>
        </div>

        {/* Action controls */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-50 dark:border-slate-900">
          <button
            onClick={handleSync}
            disabled={provider.connectionStatus !== "connected" || provider.syncStatus === "syncing"}
            className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 text-[9px] font-extrabold uppercase transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${provider.syncStatus === "syncing" ? "animate-spin" : ""}`} />
            Sync Now
          </button>
          
          <button
            onClick={handleToggle}
            className={`flex items-center justify-center gap-1 py-1.5 rounded text-[9px] font-extrabold uppercase border transition-colors ${
              provider.connectionStatus === "connected"
                ? "bg-rose-55/10 hover:bg-rose-55/20 text-rose-600 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/50 dark:text-rose-400"
                : "bg-emerald-55/10 hover:bg-emerald-55/20 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/50 dark:text-emerald-400"
            }`}
          >
            {provider.connectionStatus === "connected" ? (
              <>
                <Pause className="w-3 h-3" />
                Pause Conn
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                Resume Conn
              </>
            )}
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
