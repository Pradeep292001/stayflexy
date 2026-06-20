"use client"

import React from "react"
import { useParams, useRouter } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useAnalyticsStore } from "@/infrastructure/store/analytics-store"
import BookingChart from "@/components/analytics/BookingChart"
import KPICard from "@/components/analytics/KPICard"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { Calendar, ShieldAlert, ChevronLeft } from "lucide-react"

export default function BookingsAnalyticsPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { kpis, revenueTrend } = useAnalyticsStore()

  return (
    <PageContainer
      title="Booking Volume Trends"
      description="Track daily reservations counts, analyze customer cancellation ratios, and evaluate stay parameters."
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
        <KPICard title="Reservations Today" value={kpis.bookingsToday} change={12.0} icon={Calendar} />
        <KPICard title="Active Cancellations Today" value={kpis.cancellations} change={-15.0} icon={ShieldAlert} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Left: Booking Trend Bar Chart */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Booking Intake Trend</CardTitle>
              <CardDescription className="text-xs">Daily reservation volume intakes mapped across weekly schedules.</CardDescription>
            </CardHeader>
            <CardContent>
              <BookingChart data={revenueTrend} />
            </CardContent>
          </Card>
        </div>

        {/* Right: Cancellations breakdown card */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Cancellation Factors</CardTitle>
              <CardDescription className="text-xs">Key metrics mapping cancellations details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="p-3.5 rounded-lg border bg-rose-500/5 dark:bg-rose-950/5 border-rose-100 dark:border-rose-950/50 space-y-2">
                <span className="font-bold text-rose-600 dark:text-rose-400">cancellation rate: 9.3%</span>
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  Cancellations are down by 15% today compared to last week's average. Dynamic booking policies recommended.
                </p>
              </div>
              <div className="space-y-2">
                <span className="block text-[8px] font-extrabold uppercase text-slate-400">Top Cancellation Reasons</span>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-600 dark:text-slate-350">Travel plans changed</span>
                    <span className="font-bold">45%</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-600 dark:text-slate-350">Weather / delays</span>
                    <span className="font-bold">25%</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-600 dark:text-slate-350">Found cheaper competitor</span>
                    <span className="font-bold">18%</span>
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
