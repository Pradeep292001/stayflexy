"use client"

import React, { useState } from "react"
import { useDashboardStore } from "../../infrastructure/store/dashboard-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { RefreshCw, Bed, DollarSign, Key, DoorOpen, Brush, Percent } from "lucide-react"

export default function KPICards() {
  const { kpis, updateKPIs } = useDashboardStore()
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleOptimisticRefresh = () => {
    setIsRefreshing(true)
    
    // Simulate optimistic refetch delay
    setTimeout(() => {
      // Apply slight random variance to represent fresh live database query
      const deltaOccupancy = Math.floor(Math.random() * 3) - 1
      const deltaAdr = Math.floor(Math.random() * 5) - 2
      
      const newOccupancy = Math.max(10, Math.min(100, kpis.occupancyRate + deltaOccupancy))
      const newAdr = Math.max(50, kpis.adr + deltaAdr)
      const newRevPar = Math.round((newOccupancy / 100) * newAdr * 10) / 10

      updateKPIs({
        occupancyRate: newOccupancy,
        adr: newAdr,
        revpar: newRevPar,
        revenueToday: kpis.revenueToday + (Math.random() > 0.5 ? 120 : 0)
      })
      
      setIsRefreshing(false)
    }, 800)
  }

  const cardsData = [
    {
      title: "Occupancy Rate",
      value: `${kpis.occupancyRate}%`,
      description: "Based on active arrivals",
      icon: Percent,
      color: "text-blue-500 bg-blue-500/10"
    },
    {
      title: "ADR",
      value: `$${kpis.adr}`,
      description: "Average Daily Rate",
      icon: DollarSign,
      color: "text-emerald-500 bg-emerald-500/10"
    },
    {
      title: "RevPAR",
      value: `$${kpis.revpar}`,
      description: "Per Available Room",
      icon: DollarSign,
      color: "text-amber-500 bg-amber-500/10"
    },
    {
      title: "Revenue Today",
      value: `$${kpis.revenueToday.toLocaleString()}`,
      description: "+14% from last week",
      icon: DollarSign,
      color: "text-indigo-500 bg-indigo-500/10"
    },
    {
      title: "Check-ins Today",
      value: kpis.checkInsCount.toString(),
      description: "Arrived & pending keys",
      icon: Key,
      color: "text-teal-500 bg-teal-500/10"
    },
    {
      title: "Check-outs Today",
      value: kpis.checkOutsCount.toString(),
      description: "Departed checkouts",
      icon: DoorOpen,
      color: "text-orange-500 bg-orange-500/10"
    },
    {
      title: "Available Rooms",
      value: kpis.availableRooms.toString(),
      description: "Ready for allocation",
      icon: Bed,
      color: "text-purple-500 bg-purple-500/10"
    },
    {
      title: "Rooms under Cleaning",
      value: kpis.cleaningRooms.toString(),
      description: "Dirty status queue",
      icon: Brush,
      color: "text-pink-500 bg-pink-500/10"
    }
  ]

  return (
    <div className="space-y-4">
      {/* Action Header */}
      <div className="flex justify-between items-center">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Key Performance Indicators</span>
        <button
          onClick={handleOptimisticRefresh}
          disabled={isRefreshing}
          aria-label="Refresh metrics"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-[10px] font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${isRefreshing ? "animate-spin" : ""}`} />
          {isRefreshing ? "Syncing..." : "Sync Metrics"}
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cardsData.map((card, index) => {
          const Icon = card.icon
          return (
            <Card key={index} className="overflow-hidden transition-all duration-200 hover:shadow-md">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="space-y-1.5 text-left">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                    {card.title}
                  </span>
                  <div className="text-xl sm:text-2xl font-black text-slate-800 dark:text-slate-100">
                    {isRefreshing && ["ADR", "RevPAR", "Occupancy Rate", "Revenue Today"].includes(card.title) ? (
                      <div className="h-7 w-16 bg-slate-100 dark:bg-slate-900 rounded animate-pulse" />
                    ) : (
                      card.value
                    )}
                  </div>
                  <span className="block text-[9px] text-slate-400 font-medium">{card.description}</span>
                </div>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
