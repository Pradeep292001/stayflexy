"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useApiKeyStore } from "@/infrastructure/store/api-key-store"
import { useWebhookStore } from "@/infrastructure/store/webhook-store"
import { useDeveloperStore } from "@/infrastructure/store/developer-store"
import KPICard from "@/components/analytics/KPICard"
import { Card, CardContent, Button } from "@smartflexi/shared-design-system"
import {
  Code,
  Key,
  Globe,
  Terminal,
  FileCode,
  History,
  Scale,
  Sparkles,
  ArrowRight,
  Database,
  Layers,
  Activity,
  CheckCircle,
  FileText
} from "lucide-react"

export default function DeveloperDashboardConsole() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  // Load stores
  const { handleWSApiKeyEvent } = useApiKeyStore()
  const { endpoints, handleWSWebhookEvent } = useWebhookStore()
  const { dailyRequestCount, averageLatencyMs, successRate } = useDeveloperStore()

  // Simulated WS Updates
  const triggerMockWSEvent = (type: string) => {
    const randomKeyId = "key_" + Math.floor(100 + Math.random() * 900)

    switch (type) {
      case "api.key.created":
        handleWSApiKeyEvent("api.key.created", {
          id: randomKeyId,
          name: "WS Dynamic Integration Key",
          secretKey: "sk_live_" + Math.random().toString(36).substring(2, 12) + "...",
          permissions: "write"
        })
        alert(`WS Event Sim: 'api.key.created' triggered for ${randomKeyId}`)
        break

      case "webhook.sent":
        handleWSWebhookEvent("webhook.sent", {
          url: "https://api.integrationpartner.com/smartflexi-webhooks",
          event: "booking.created"
        })
        alert("WS Event Sim: 'webhook.sent' logged successful webhook post.")
        break

      case "webhook.failed":
        handleWSWebhookEvent("webhook.failed", {
          url: "https://smartflexi-analytics.io/webhooks",
          event: "payment.completed",
          code: 502
        })
        alert("WS Event Sim: 'webhook.failed' logged endpoint response failure 502.")
        break
    }
  }

  const submodules = [
    {
      title: "API Credentials",
      desc: "Manage XML/REST API keys, rotate tokens, and audit permissions.",
      href: `/${locale}/developer/api-keys`,
      color: "text-blue-500 bg-blue-500/10",
      icon: Key
    },
    {
      title: "Webhooks subscriptions",
      desc: "Register destination endpoints URLs and configure event triggers.",
      href: `/${locale}/developer/webhooks`,
      color: "text-emerald-500 bg-emerald-500/10",
      icon: Globe
    },
    {
      title: "API Playground",
      desc: "Compile REST requests, configure headers, and test payloads.",
      href: `/${locale}/developer/playground`,
      color: "text-amber-500 bg-amber-500/10",
      icon: Terminal
    },
    {
      title: "Developer SDKs",
      desc: "Download Node.js, TypeScript, Python, and Go PMS integrations.",
      href: `/${locale}/developer/sdk`,
      color: "text-indigo-500 bg-indigo-500/10",
      icon: FileCode
    },
    {
      title: "API Documentation",
      desc: "Explore OpenAPI specs, endpoint paths, and payload schemas.",
      href: `/${locale}/developer/docs`,
      color: "text-purple-500 bg-purple-500/10",
      icon: FileText
    },
    {
      title: "Logs & Telemetry",
      desc: "Check chronological request payloads and response codes.",
      href: `/${locale}/developer/logs`,
      color: "text-rose-500 bg-rose-500/10",
      icon: History
    },
    {
      title: "Quota Rate Limits",
      desc: "Verify throttling thresholds and hourly usage limits.",
      href: `/${locale}/developer/rate-limits`,
      color: "text-teal-500 bg-teal-500/10",
      icon: Scale
    },
    {
      title: "API Statistics",
      desc: "Inspect latency graphs, usage curves, and error splits.",
      href: `/${locale}/developer/reports`,
      color: "text-cyan-500 bg-cyan-500/10",
      icon: Activity
    }
  ]

  return (
    <PageContainer
      title="Developer Platform"
      description="Access API key tokens, register webhook subscriptions, download SDK packages, and execute requests in the API playground."
      action={
        <div className="flex gap-2">
          <Button
            onClick={() => triggerMockWSEvent("api.key.created")}
            className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold dark:bg-slate-100 dark:text-slate-900"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Simulate WS API Key
          </Button>
          <Button
            onClick={() => triggerMockWSEvent("webhook.sent")}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Simulate WS Webhook
          </Button>
        </div>
      }
    >
      {/* 1. KPIs Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard title="Requests (Today)" value={dailyRequestCount} icon={Code} />
        <KPICard title="Avg Latency Response" value={`${averageLatencyMs}ms`} icon={Activity} />
        <KPICard title="Success Rate Ratio" value={`${successRate}%`} icon={CheckCircle} />
        <KPICard title="Webhook Receivers" value={endpoints.length} icon={Globe} />
      </div>

      {/* 2. Submodules Menu Grid */}
      <div className="text-left space-y-4 mb-8">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 pl-1">
          Portal Integrations
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {submodules.map((item, index) => {
            const Icon = item.icon
            return (
              <Card key={index} className="hover:shadow-md transition-shadow group border border-slate-200 dark:border-slate-808">
                <CardContent className="p-4 flex flex-col justify-between h-36">
                  <div className="space-y-1.5">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${item.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">{item.title}</h4>
                    <p className="text-[10px] text-slate-450 leading-relaxed">{item.desc}</p>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <Link
                      href={item.href}
                      className="text-[9px] font-black uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1 hover:underline"
                    >
                      Open Submodule
                      <ArrowRight className="w-2.5 h-2.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* 3. Developer Portal Intro Banner */}
      <div className="text-left bg-white dark:bg-slate-950 p-6 border rounded-xl space-y-3">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Database className="w-4 h-4 text-blue-500" />
          Smartflexi open PMS Server API Architecture
        </h4>
        <p className="text-xs text-slate-500 leading-relaxed max-w-3xl">
          The Smartflexi developer portal offers secure RESTful JSON APIs and WebSocket subscription endpoints to build integrations with channel managers, customer relations databases (CRM), key-card locks, and smart room IoT devices. All actions require Bearer API key authentication.
        </p>
      </div>
    </PageContainer>
  )
}
