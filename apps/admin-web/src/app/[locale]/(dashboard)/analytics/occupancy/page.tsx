"use client"

import React from "react"
import { useParams, useRouter } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useAnalyticsStore } from "@/infrastructure/store/analytics-store"
import OccupancyChart from "@/components/analytics/OccupancyChart"
import HeatmapChart from "@/components/analytics/HeatmapChart"
import KPICard from "@/components/analytics/KPICard"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { Activity, Calendar, ChevronLeft } from "lucide-react"

export default function OccupancyAnalyticsPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { kpis, occupancyTrend } = useAnalyticsStore()

  return (
    <PageContainer
      title="Occupancy & Room Utilization"
      description="Track room occupancy percentages, evaluate heatmaps peak periods, and optimize inventory distribution cycles."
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
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <KPICard title="Current Occupancy" value={`${kpis.occupancy}%`} change={3.4} icon={Activity} />
        <KPICard title="Average Length of Stay" value={`${kpis.averageStayLength} Days`} icon={Calendar} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Left: Occupancy Trend Area Chart */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Occupancy Timeline Trend</CardTitle>
              <CardDescription className="text-xs">Daily occupancy utilization levels mapped across weekdays.</CardDescription>
            </CardHeader>
            <CardContent>
              <OccupancyChart data={occupancyTrend} />
            </CardContent>
          </Card>
        </div>

        {/* Right: Room Shading Heatmap */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Room Class Utilization Heatmap</CardTitle>
              <CardDescription className="text-xs">Weekly density mapping highlighting peak periods and low-demand cycles.</CardDescription>
            </CardHeader>
            <CardContent>
              <HeatmapChart />
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
