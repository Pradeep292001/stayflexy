"use client"

import React from "react"
import { useParams, useRouter } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useAnalyticsStore } from "@/infrastructure/store/analytics-store"
import ChannelChart from "@/components/analytics/ChannelChart"
import KPICard from "@/components/analytics/KPICard"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { Globe, TrendingUp, ChevronLeft } from "lucide-react"

export default function ChannelAnalyticsPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { channelDistribution } = useAnalyticsStore()

  // Calculate direct website percentage
  const directWeb = channelDistribution.find((c) => c.channel === "Direct Website")
  const directPercentage = directWeb ? directWeb.value : 0

  return (
    <PageContainer
      title="OTA Channels Distribution"
      description="Evaluate reservations sources, monitor Online Travel Agency (OTA) commission ratios, and check direct website conversions."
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
        <KPICard title="Direct Conversion Rate" value={`${directPercentage}%`} change={4.2} icon={TrendingUp} />
        <KPICard title="Channels Monitored" value={`${channelDistribution.length} Channels`} icon={Globe} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Left: Channel distribution chart */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Reservations Source Shares</CardTitle>
              <CardDescription className="text-xs">Donut breakdown comparing OTA contributions against direct conversions.</CardDescription>
            </CardHeader>
            <CardContent>
              <ChannelChart data={channelDistribution} />
            </CardContent>
          </Card>
        </div>

        {/* Right: Channels conversion statistics */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">OTA commission alerts</CardTitle>
              <CardDescription className="text-xs">Active channel commission spend metrics.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="p-3.5 rounded-lg border bg-blue-500/5 dark:bg-blue-950/5 border-blue-100 dark:border-blue-950/50 space-y-2">
                <span className="font-bold text-blue-600 dark:text-blue-400">Direct bookings target: 50%</span>
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  Currently direct website bookings account for {directPercentage}%. Direct rates promotion campaign active.
                </p>
              </div>
              <div className="space-y-2">
                <span className="block text-[8px] font-extrabold uppercase text-slate-400">OTA Commission Rates</span>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-600 dark:text-slate-350">Booking.com</span>
                    <span className="font-bold text-slate-700 dark:text-slate-350">15.0%</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-600 dark:text-slate-350">Expedia</span>
                    <span className="font-bold text-slate-700 dark:text-slate-350">18.0%</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-600 dark:text-slate-350">Airbnb</span>
                    <span className="font-bold text-slate-700 dark:text-slate-350">3.0%</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
