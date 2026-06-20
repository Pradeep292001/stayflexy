"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useAnalyticsStore } from "@/infrastructure/store/analytics-store"
import KPICard from "@/components/analytics/KPICard"
import ExportModal from "@/components/analytics/ExportModal"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { Activity, DollarSign, Calendar, TrendingUp, ShieldAlert, Globe, Compass, ArrowRight, Download } from "lucide-react"

export default function AnalyticsDashboardPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { kpis } = useAnalyticsStore()
  const [isExportOpen, setIsExportOpen] = useState(false)

  // Sub-modules cards configuration
  const modules = [
    {
      title: "Revenue Management",
      desc: "Inspect RevPAR, dynamic pricing policies, and pricing history.",
      href: `/${locale}/analytics/revenue`,
      color: "text-blue-500 bg-blue-500/10",
      icon: DollarSign
    },
    {
      title: "Occupancy Metrics",
      desc: "Track room utilization rates, heatmaps, and peak periods.",
      href: `/${locale}/analytics/occupancy`,
      color: "text-green-500 bg-green-500/10",
      icon: Activity
    },
    {
      title: "Bookings Trends",
      desc: "Analyze incoming volumes, cancellation statistics, and stay lengths.",
      href: `/${locale}/analytics/bookings`,
      color: "text-amber-500 bg-amber-500/10",
      icon: Calendar
    },
    {
      title: "OTA Channels Distribution",
      desc: "Evaluate OTA splits, direct conversions, and source metrics.",
      href: `/${locale}/analytics/channels`,
      color: "text-purple-500 bg-purple-500/10",
      icon: Globe
    },
    {
      title: "Competitor Pricing",
      desc: "Review competitor rate changes and apply AI pricing recomendations.",
      href: `/${locale}/analytics/pricing`,
      color: "text-indigo-500 bg-indigo-500/10",
      icon: Compass
    },
    {
      title: "Predictions & Forecasting",
      desc: "Model 30-day occupancy, revenue, and bookings forecasts.",
      href: `/${locale}/analytics/forecasts`,
      color: "text-rose-500 bg-rose-500/10",
      icon: TrendingUp
    }
  ]

  return (
    <PageContainer
      title="Revenue & Analytics Console"
      description="Inspect key business performance indicators, monitor dynamic pricing strategies, and review occupancy forecasts."
      action={
        <Button
          onClick={() => setIsExportOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
        >
          <Download className="w-3.5 h-3.5 mr-1" />
          Export Reports
        </Button>
      }
    >
      {/* 1. KPIs Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard title="Occupancy Rate" value={`${kpis.occupancy}%`} change={3.4} icon={Activity} />
        <KPICard title="Average Daily Rate" value={kpis.adr} change={1.2} isCurrency icon={DollarSign} />
        <KPICard title="RevPAR" value={kpis.revpar} change={4.5} isCurrency icon={TrendingUp} />
        <KPICard title="Revenue Today" value={kpis.revenueToday} change={8.1} isCurrency icon={DollarSign} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard title="Monthly Revenue" value={kpis.revenueThisMonth} change={5.2} isCurrency icon={DollarSign} />
        <KPICard title="Bookings Today" value={kpis.bookingsToday} change={12.0} icon={Calendar} />
        <KPICard title="Cancellations Today" value={kpis.cancellations} change={-15.0} icon={ShieldAlert} />
        <KPICard title="Average Length of Stay" value={`${kpis.averageStayLength} Days`} icon={Activity} />
      </div>

      {/* 2. Menu options */}
      <div className="text-left space-y-3">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider pl-1">
          Analytics Submodules
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((item, index) => {
            const Icon = item.icon
            return (
              <Card key={index} className="hover:shadow-md transition-shadow group">
                <CardContent className="p-5 flex flex-col justify-between h-40">
                  <div className="space-y-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.color}`}>
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-850 dark:text-slate-200">{item.title}</h4>
                    <p className="text-[11px] text-slate-450 leading-relaxed">{item.desc}</p>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <Link
                      href={item.href}
                      className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1 hover:underline"
                    >
                      Explore Reports
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Export Modal */}
      <ExportModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />
    </PageContainer>
  )
}
