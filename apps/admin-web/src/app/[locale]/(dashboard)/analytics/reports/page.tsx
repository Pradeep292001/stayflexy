"use client"

import React from "react"
import { useParams, useRouter } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useAnalyticsStore } from "@/infrastructure/store/analytics-store"
import { useRevenueStore } from "@/infrastructure/store/revenue-store"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { BarChart2, TrendingUp, ChevronLeft, FileText, CheckCircle2 } from "lucide-react"

export default function AnalyticsReportsPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { kpis } = useAnalyticsStore()
  const { recommendations, pricingHistory } = useRevenueStore()

  // Calculations
  const pendingRecsCount = recommendations.filter(r => !r.applied).length
  const appliedRecsCount = recommendations.filter(r => r.applied).length

  return (
    <PageContainer
      title="Analytics & Operations Reports"
      description="Database breakdown reporting business revenue metrics, dynamic pricing suggestions, and channels performance logs."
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
      {/* 1. Reports KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total RevPAR Target</span>
              <h3 className="text-2xl font-black text-blue-650">${kpis.revpar}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Monthly Revenue</span>
              <h3 className="text-2xl font-black text-green-600 dark:text-green-400">${kpis.revenueThisMonth.toLocaleString()}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-green-500/10 text-green-650">
              <BarChart2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">AI Recommendations applied</span>
              <h3 className="text-2xl font-black text-slate-850 dark:text-slate-100">{appliedRecsCount} Rules</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Rate Adjustments Logged</span>
              <h3 className="text-2xl font-black text-slate-850 dark:text-slate-100">{pricingHistory.length} Changes</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-600">
              <FileText className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-left">
        {/* Left: General report details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold">Revenue Reports Distribution</CardTitle>
            <CardDescription className="text-xs">Summary details on room class turnovers and metrics.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-500 leading-relaxed">
            <p>
              This console compiles active business statistics. All data is dynamically refreshed and verified using competitor rate audits and occupancy forecasts indicators.
            </p>
            <div className="p-3 bg-slate-50 dark:bg-slate-900 border rounded-lg space-y-1.5 font-mono text-[10px]">
              <div>Target occupancy ratio: <span className="font-bold text-slate-700 dark:text-slate-300">85%</span></div>
              <div>Current occupancy ratio: <span className="font-bold text-blue-650">{kpis.occupancy}%</span></div>
              <div>ADR current value: <span className="font-bold text-slate-700 dark:text-slate-300">${kpis.adr}</span></div>
              <div>Total cancellations: <span className="font-bold text-rose-500">{kpis.cancellations} today</span></div>
            </div>
          </CardContent>
        </Card>

        {/* Right: AI rules audit */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold">AI Strategy Ratios</CardTitle>
            <CardDescription className="text-xs">Summary of pricing decisions applied via AI recommendations.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between font-semibold">
                <span>Recommendations Pending</span>
                <span>{pendingRecsCount} Rules</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                <div className="bg-amber-500 h-2 rounded-full" style={{ width: `${(pendingRecsCount / (pendingRecsCount + appliedRecsCount || 1)) * 100}%` }} />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between font-semibold">
                <span>Recommendations Applied</span>
                <span>{appliedRecsCount} Rules</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                <div className="bg-green-600 h-2 rounded-full" style={{ width: `${(appliedRecsCount / (pendingRecsCount + appliedRecsCount || 1)) * 100}%` }} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
