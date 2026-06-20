"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import RateLimitCard from "@/components/developer/RateLimitCard"
import { Card, CardHeader, CardTitle, CardContent } from "@smartflexi/shared-design-system"
import { Scale, Clock, Settings } from "lucide-react"

export default function RateLimitsPortalPage() {
  const tiers = [
    { name: "Developer Sandbox Tier", hourlyLimit: 1000, burstLimit: "10 req/sec", description: "Default rate limit for testing/debugging keys." },
    { name: "Live Production default", hourlyLimit: 10000, burstLimit: "250 req/sec", description: "Standard limit for active tenant integrations." },
    { name: "Enterprise Custom Tier", hourlyLimit: 50000, burstLimit: "1000 req/sec", description: "Configured for large corporate hotel groups." }
  ]

  return (
    <PageContainer
      title="Quota Rate Limits"
      description="Inspect current request quotas, configure burst thresholds, and view throttling incident histories."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start text-left">
        {/* Left Column: Usage Card */}
        <div className="lg:col-span-1">
          <RateLimitCard />
        </div>

        {/* Right Column: Rate Limit Tiers */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-850 flex items-center gap-1.5">
              <Settings className="w-4.5 h-4.5 text-blue-500" />
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-250">
                Rate Limit Tiers Configurations
              </h3>
            </div>

            <div className="divide-y divide-slate-150 dark:divide-slate-850 text-xs">
              {tiers.map((tier, idx) => (
                <div key={idx} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/20 dark:hover:bg-slate-900/10">
                  <div className="space-y-1">
                    <h4 className="font-bold text-slate-850 dark:text-slate-200">{tier.name}</h4>
                    <p className="text-[10px] text-slate-500">{tier.description}</p>
                  </div>
                  <div className="text-right space-y-0.5 shrink-0 font-mono">
                    <span className="block text-[8px] font-bold uppercase text-slate-400">Limits</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{tier.hourlyLimit} req/hr</span>
                    <span className="block text-[9px] text-slate-450">{tier.burstLimit} burst</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
