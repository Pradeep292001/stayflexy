"use client"

import React from "react"
import { useParams, useRouter } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useRevenueStore } from "@/infrastructure/store/revenue-store"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { DollarSign, Sparkles, ChevronLeft, Compass, ArrowRight } from "lucide-react"

export default function PricingStrategyPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { competitorRates, recommendations, pricingHistory, applyRecommendation, dismissRecommendation } = useRevenueStore()

  // Filter recommendations to unapplied only
  const activeRecs = recommendations.filter((r) => !r.applied)

  const handleApply = (id: string) => {
    applyRecommendation(id)
    alert("AI pricing recommendation applied successfully!")
  }

  return (
    <PageContainer
      title="Dynamic Pricing Strategy"
      description="Inspect competitor hotel standard rates, review AI price recommendations, and track historical rate changes."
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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Left Column: Competitor Rates & History Log */}
        <div className="lg:col-span-2 space-y-6">
          {/* Competitor Rates Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <Compass className="w-4.5 h-4.5 text-blue-600" />
                Competitor Rate Intelligence
              </CardTitle>
              <CardDescription className="text-xs">Market rate survey of local properties within 2 miles.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-550 dark:text-slate-400">
                  <thead className="text-[9px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/10 border-b">
                    <tr>
                      <th className="py-2.5 px-4">Hotel Property</th>
                      <th className="py-2.5 px-4">Standard Rate</th>
                      <th className="py-2.5 px-4">Deluxe Rate</th>
                      <th className="py-2.5 px-4 text-right">Suite Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {competitorRates.map((comp) => (
                      <tr key={comp.hotelName} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                        <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-350">{comp.hotelName}</td>
                        <td className="py-3 px-4 font-semibold">${comp.standardRate}</td>
                        <td className="py-3 px-4 font-semibold">${comp.deluxeRate}</td>
                        <td className="py-3 px-4 font-bold text-right text-slate-800 dark:text-slate-200">${comp.suiteRate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Pricing Adjustments History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Rates Modification Timeline</CardTitle>
              <CardDescription className="text-xs">Audit log tracking manual adjustments and system recommendations approvals.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-550 dark:text-slate-400">
                  <thead className="text-[9px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/10 border-b">
                    <tr>
                      <th className="py-2.5 px-4">Date / Time</th>
                      <th className="py-2.5 px-4">Room Class</th>
                      <th className="py-2.5 px-4">Old Rate</th>
                      <th className="py-2.5 px-4">New Rate</th>
                      <th className="py-2.5 px-4 text-right">Adjusted By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {pricingHistory.map((hist) => (
                      <tr key={hist.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                        <td className="py-3 px-4 font-medium text-slate-400">{hist.timestamp}</td>
                        <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">{hist.roomTypeName}</td>
                        <td className="py-3 px-4 text-slate-450">${hist.oldRate}</td>
                        <td className="py-3 px-4 font-bold text-green-650">${hist.newRate}</td>
                        <td className="py-3 px-4 text-right font-medium text-slate-500">{hist.updatedBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: AI Recommendations */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <Sparkles className="w-4.5 h-4.5 text-blue-500 animate-pulse" />
                AI Dynamic Rates Advisor
              </CardTitle>
              <CardDescription className="text-xs">Suggestions generated by AI forecasting algorithms.</CardDescription>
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
