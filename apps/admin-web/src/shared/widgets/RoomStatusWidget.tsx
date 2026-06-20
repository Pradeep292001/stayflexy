"use client"

import React from "react"
import { useDashboardStore } from "../../infrastructure/store/dashboard-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@smartflexi/shared-design-system"

export default function RoomStatusWidget() {
  const { kpis } = useDashboardStore()
  
  // Custom mock split stats
  const cleanCount = 38
  const inspectedCount = 8
  const dirtyCount = kpis.cleaningRooms
  const oooCount = 2
  const totalRooms = cleanCount + inspectedCount + dirtyCount + oooCount

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-sm font-bold flex items-center gap-1.5">
          <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          Room Condition Summary
        </CardTitle>
        <CardDescription className="text-xs">Active PMS property rooms statuses</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Grid */}
        <div className="space-y-2.5">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Inspected & Clean</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{cleanCount} Rooms ({Math.round(cleanCount/totalRooms*100)}%)</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${(cleanCount/totalRooms)*100}%` }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Pending Inspection</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">{inspectedCount} Rooms ({Math.round(inspectedCount/totalRooms*100)}%)</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div className="bg-blue-500 h-full rounded-full" style={{ width: `${(inspectedCount/totalRooms)*100}%` }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Dirty / Under Cleaning</span>
              <span className="font-bold text-amber-600 dark:text-amber-400">{dirtyCount} Rooms ({Math.round(dirtyCount/totalRooms*100)}%)</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div className="bg-amber-500 h-full rounded-full animate-pulse" style={{ width: `${(dirtyCount/totalRooms)*100}%` }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Out of Order (Maintenance)</span>
              <span className="font-bold text-red-600 dark:text-red-400">{oooCount} Rooms ({Math.round(oooCount/totalRooms*100)}%)</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div className="bg-red-500 h-full rounded-full" style={{ width: `${(oooCount/totalRooms)*100}%` }} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
