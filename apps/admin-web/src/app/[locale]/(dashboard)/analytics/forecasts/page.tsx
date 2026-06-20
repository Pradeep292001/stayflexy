"use client"

import React from "react"
import { useParams, useRouter } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useForecastStore } from "@/infrastructure/store/forecast-store"
import ForecastChart from "@/components/analytics/ForecastChart"
import KPICard from "@/components/analytics/KPICard"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { TrendingUp, BarChart2, ChevronLeft } from "lucide-react"

export default function ForecastAnalyticsPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { forecasts } = useForecastStore()

  // Predictions stats summaries
  const avgPredictedOccupancy = Math.round(forecasts.reduce((acc, curr) => acc + curr.predictedOccupancy, 0) / forecasts.length)
  const totalPredictedRevenue = forecasts.reduce((acc, curr) => acc + curr.predictedRevenue, 0)
  const avgPredictedBookings = Math.round(forecasts.reduce((acc, curr) => acc + curr.predictedBookings, 0) / forecasts.length)

  return (
    <PageContainer
      title="Predictions & Occupancy Forecasts"
      description="Evaluate 30-day occupancy predictions, monitor predicted revenue streams, and verify confidence intervals."
      action={
        <Button
          onClick={() => router.push(`/${locale}/analytics`)}
          variant="outline"
          className="text-xs font-semibold"
        >
          <ChevronLeft className="w-3.5 h-3.5 mr-1" />
          Back to Dashboard
        </Button>
      }
    >
      {/* KPIs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <KPICard title="Avg Predicted Occupancy" value={`${avgPredictedOccupancy}%`} change={4.2} icon={TrendingUp} />
        <KPICard title="Total Forecasted Revenue" value={totalPredictedRevenue} change={6.8} isCurrency icon={BarChart2} />
        <KPICard title="Avg Predicted Bookings" value={`${avgPredictedBookings} / day`} icon={BarChart2} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Left: Forecast Composed Chart */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">7-Day Occupancy Forecast Trend</CardTitle>
              <CardDescription className="text-xs">Predicted occupancy line with shaded confidence boundaries.</CardDescription>
            </CardHeader>
            <CardContent>
              <ForecastChart data={forecasts} />
            </CardContent>
          </Card>
        </div>

        {/* Right: Forecast Ledger List */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Predictions Ledger</CardTitle>
              <CardDescription className="text-xs">Chronological prediction values.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                <table className="w-full text-left text-xs text-slate-550 dark:text-slate-400">
                  <thead className="text-[9px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/10 border-b">
                    <tr>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Occupancy</th>
                      <th className="py-2.5 px-4 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {forecasts.map((f) => (
                      <tr key={f.date} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                        <td className="py-2.5 px-4 font-bold">{f.date}</td>
                        <td className="py-2.5 px-4 font-semibold text-blue-650">{f.predictedOccupancy}%</td>
                        <td className="py-2.5 px-4 font-bold text-right text-slate-800 dark:text-slate-200">${f.predictedRevenue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
