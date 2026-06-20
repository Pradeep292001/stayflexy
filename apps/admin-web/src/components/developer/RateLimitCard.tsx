"use client"

import React from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@smartflexi/shared-design-system"
import { AlertTriangle, ShieldCheck, Flame, Scale } from "lucide-react"

export default function RateLimitCard() {
  // Mock rate limits parameters
  const limitPerHour = 10000
  const currentUsage = 8429
  const percentage = Math.round((currentUsage / limitPerHour) * 100)

  const throttledCount = 14
  
  return (
    <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 text-left">
      <CardHeader className="p-5 pb-0">
        <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-250 flex items-center gap-1.5">
          <Scale className="w-4.5 h-4.5 text-blue-500" />
          API Request Quota Rate Limit
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5 space-y-4 text-xs font-medium">
        {/* Progress bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-bold text-slate-700 dark:text-slate-350">
            <span>Hourly Limit Capacity</span>
            <span>{currentUsage} / {limitPerHour} requests ({percentage}%)</span>
          </div>
          <div className="w-full h-2 rounded bg-slate-100 dark:bg-slate-900 overflow-hidden">
            <div className="h-full bg-blue-500" style={{ width: `${percentage}%` }}></div>
          </div>
        </div>

        {/* Stats metrics */}
        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-50 dark:border-slate-900">
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border">
            <span className="block text-[8px] font-black uppercase text-slate-400 mb-1">Throttling Incidents</span>
            <div className="flex items-center gap-1.5 font-mono font-bold text-slate-850 dark:text-slate-150">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              {throttledCount} times (Today)
            </div>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border">
            <span className="block text-[8px] font-black uppercase text-slate-400 mb-1">Burst Limit</span>
            <div className="flex items-center gap-1.5 font-mono font-bold text-slate-850 dark:text-slate-150">
              <Flame className="w-4 h-4 text-blue-500" />
              250 req/sec
            </div>
          </div>
        </div>

        {percentage >= 80 && (
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 text-[10px] text-amber-600 dark:text-amber-400 leading-normal flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              Warning: API Client token is approaching 85% of hourly quota ceiling. Automatic throttling triggers will activate if limit is breached.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
