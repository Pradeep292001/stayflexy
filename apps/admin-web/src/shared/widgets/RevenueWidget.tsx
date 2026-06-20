"use client"

import React from "react"
import { useDashboardStore } from "../../infrastructure/store/dashboard-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@smartflexi/shared-design-system"
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"

export default function RevenueWidget() {
  const { revenueTrend, kpis } = useDashboardStore()

  // Format currency value helper
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(val)
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row justify-between items-start pb-2">
        <div>
          <CardTitle className="text-sm font-bold flex items-center gap-1.5">
            <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M12 16v1m0-2H6a2 2 0 00-2 2v3h16v-3a2 2 0 00-2-2h-6z" />
            </svg>
            Revenue Strategy Analysis
          </CardTitle>
          <CardDescription className="text-xs">Umsatz performance & checkouts collections</CardDescription>
        </div>
        <div className="text-right">
          <span className="block text-[9px] text-slate-400 font-bold uppercase">Today's Revenue</span>
          <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">{formatCurrency(kpis.revenueToday)}</span>
        </div>
      </CardHeader>
      <CardContent className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={revenueTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="revenueColor" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" className="dark:stroke-slate-800" />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#94A3B8", fontSize: 9 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tickFormatter={(tick) => `$${tick}`}
              tick={{ fill: "#94A3B8", fontSize: 9 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0F172A",
                border: "none",
                borderRadius: "6px",
                fontSize: "10px",
                color: "#F8FAFC"
              }}
              formatter={(val: any) => [formatCurrency(val), "Revenue"]}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#10B981"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#revenueColor)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
