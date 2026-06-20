"use client"

import React from "react"
import { useDashboardStore } from "../../infrastructure/store/dashboard-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@smartflexi/shared-design-system"

export default function OccupancyWidget() {
  const { kpis } = useDashboardStore()
  const occupancyRate = kpis.occupancyRate

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-sm font-bold flex items-center gap-1.5">
          <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z" />
          </svg>
          Occupancy Rate
        </CardTitle>
        <CardDescription className="text-xs">Real-time room occupancy</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col justify-center items-center py-4">
        {/* Circle Gauge wrapper */}
        <div className="relative w-28 h-28 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            {/* Background Circle */}
            <circle
              className="text-slate-100 dark:text-slate-800"
              strokeWidth="8"
              stroke="currentColor"
              fill="transparent"
              r="38"
              cx="50"
              cy="50"
            />
            {/* Progress Circle */}
            <circle
              className="text-blue-600 dark:text-blue-500 transition-all duration-500"
              strokeWidth="8"
              strokeDasharray={2 * Math.PI * 38}
              strokeDashoffset={((100 - occupancyRate) / 100) * (2 * Math.PI * 38)}
              strokeLinecap="round"
              stroke="currentColor"
              fill="transparent"
              r="38"
              cx="50"
              cy="50"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="text-xl font-black text-slate-800 dark:text-slate-100">{occupancyRate}%</span>
            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">Occupied</span>
          </div>
        </div>

        {/* Small descriptors */}
        <div className="flex gap-4 mt-4 w-full text-center text-xs border-t border-slate-100 dark:border-slate-800/80 pt-3">
          <div className="w-1/2">
            <span className="block text-slate-400 font-medium text-[9px] uppercase">Available</span>
            <span className="font-bold text-slate-800 dark:text-slate-100">{kpis.availableRooms} Rooms</span>
          </div>
          <div className="w-1/2">
            <span className="block text-slate-400 font-medium text-[9px] uppercase">Cleaning</span>
            <span className="font-bold text-slate-800 dark:text-slate-100">{kpis.cleaningRooms} Rooms</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
