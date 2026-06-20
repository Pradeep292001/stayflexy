"use client"

import React from "react"
import { useParams, useRouter } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useAnalyticsStore } from "@/infrastructure/store/analytics-store"
import { useRevenueStore } from "@/infrastructure/store/revenue-store"
import RevenueChart from "@/components/analytics/RevenueChart"
import KPICard from "@/components/analytics/KPICard"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { DollarSign, TrendingUp, Sparkles, ChevronLeft } from "lucide-react"

export default function RevenueAnalyticsPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { kpis, revenueTrend } = useAnalyticsStore()
  const { recommendations, applyRecommendation, dismissRecommendation } = useRevenueStore()

  // Limit recommendations to unapplied only
  const activeRecs = recommendations.filter((r) => !r.applied)

  const handleApply = (id: string) => {
    applyRecommendation(id)
    alert("AI pricing recommendation applied successfully!")
  }

  return (
    <PageContainer
      title="Revenue Performance Analytics"
      description="Monitor Revenue Per Available Room (RevPAR), analyze daily revenues trends, and apply dynamic AI rate optimizations."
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
        <KPICard title="Revenue Today" value={kpis.revenueToday} change={8.1} isCurrency icon={DollarSign} />
        <KPICard title="RevPAR" value={kpis.revpar} change={4.5} isCurrency icon={TrendingUp} />
        <KPICard title="ADR" value={kpis.adr} change={1.2} isCurrency icon={DollarSign} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Left: Revenue Trend Chart */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Revenue Timeline Trend</CardTitle>
              <CardDescription className="text-xs">Daily gross booking revenues mapped against weekly cycles.</CardDescription>
            </CardHeader>
            <CardContent>
              <RevenueChart data={revenueTrend} />
            </CardContent>
          </Card>
        </div>

        {/* Right: Dynamic Pricing Recommendations */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <Sparkles className="w-4.5 h-4.5 text-blue-500 animate-pulse" />
                AI Dynamic Rates Advisor
              </CardTitle>
              <CardDescription className="text-xs">Dynamic pricing recommendations generated based on demand forecasting.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeRecs.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-400 italic">No recommendations pending.</p>
              ) : (
                <div className="space-y-3">
                  {activeRecs.map((rec) => (
                    <div
                      key={rec.id}
                      className="p-3 rounded-lg border bg-slate-50/50 dark:bg-slate-900/10 text-xs space-y-2"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{rec.roomTypeName}</span>
                          <p className="text-[10px] text-slate-450 mt-0.5 leading-relaxed">{rec.reason}</p>
                        </div>
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          {rec.confidenceScore}% Conf
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-[10px] pt-1.5 border-t border-slate-100 dark:border-slate-800/80">
                        <div className="flex gap-4">
                          <div>
                            <span className="text-slate-400">Current:</span>
                            <span className="font-bold ml-1">${rec.currentRate}</span>
                          </div>
                          <div>
                            <span className="text-slate-400">Rec:</span>
                            <span className="font-black text-green-600 dark:text-green-400 ml-1">${rec.recommendedRate}</span>
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => dismissRecommendation(rec.id)}
                            className="px-2 py-1 rounded border hover:bg-slate-50 dark:hover:bg-slate-900 text-[9px] font-bold"
                          >
                            Dismiss
                          </button>
                          <button
                            onClick={() => handleApply(rec.id)}
                            className="px-2 py-1 rounded bg-slate-900 dark:bg-slate-100 dark:text-slate-900 text-white text-[9px] font-black uppercase"
                          >
                            Apply Rate
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
