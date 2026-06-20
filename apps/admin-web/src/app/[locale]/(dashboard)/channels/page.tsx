"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useProviderStore } from "@/infrastructure/store/provider-store"
import { useSyncStore } from "@/infrastructure/store/sync-store"
import { useReservationStore } from "@/infrastructure/store/reservation-store"
import ProviderCard from "@/components/channels/ProviderCard"
import KPICard from "@/components/analytics/KPICard"
import { Card, CardContent, Button } from "@smartflexi/shared-design-system"
import {
  Globe,
  Settings,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Sliders,
  Database,
  DollarSign,
  CalendarDays,
  AlertOctagon,
  FileCheck,
  BarChart3
} from "lucide-react"

export default function ChannelConsolePage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  // Load stores
  const { providers, handleWSProviderEvent } = useProviderStore()
  const { handleWSSyncEvent } = useSyncStore()
  const { handleWSReservationEvent } = useReservationStore()

  // Stats calculation
  const totalConnected = providers.filter((p) => p.connectionStatus === "connected").length
  const healthyCount = providers.filter((p) => p.health === "healthy").length
  const syncingCount = providers.filter((p) => p.syncStatus === "syncing").length
  const failedCount = providers.filter((p) => p.syncStatus === "failed").length

  // Simulated WS Updates
  const triggerMockWSEvent = (type: string) => {
    switch (type) {
      case "ota.sync.completed":
        handleWSProviderEvent("ota.sync.completed", { providerId: "OTA-AGODA" })
        handleWSSyncEvent("ota.sync.completed", {
          providerId: "OTA-AGODA",
          providerName: "Agoda",
          syncType: "all",
          details: "Agoda REST API allotments sync cleared."
        })
        alert("WS Event Sim: 'ota.sync.completed' triggered for Agoda.")
        break

      case "ota.sync.failed":
        handleWSProviderEvent("ota.sync.failed", { providerId: "OTA-BOOKING" })
        handleWSSyncEvent("ota.sync.failed", {
          providerId: "OTA-BOOKING",
          providerName: "Booking.com",
          syncType: "pricing",
          details: "Failed to push rates: Timeout (WS simulation)."
        })
        alert("WS Event Sim: 'ota.sync.failed' triggered for Booking.com.")
        break

      case "booking.created":
        handleWSReservationEvent("booking.created", {
          id: "RES-WS-" + Math.floor(1000 + Math.random() * 9000),
          isOTA: true,
          channelId: "AC-101",
          providerName: "Booking.com",
          guestName: "Sarah Connor (WS)",
          roomTypeName: "Standard Queen",
          checkInDate: new Date().toISOString().slice(0, 10),
          checkOutDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          totalAmount: 435,
          status: "imported"
        })
        alert("WS Event Sim: 'booking.created' OTA reservation imported.")
        break
    }
  }

  const submodules = [
    {
      title: "Room Mappings",
      desc: "Link your local PMS room types to OTA channel listing IDs.",
      href: `/${locale}/channels/mappings`,
      color: "text-blue-500 bg-blue-500/10",
      icon: Sliders
    },
    {
      title: "Inventory Sync",
      desc: "Check available room inventory allotments and update sync paths.",
      href: `/${locale}/channels/inventory-sync`,
      color: "text-emerald-500 bg-emerald-500/10",
      icon: Database
    },
    {
      title: "Pricing Sync",
      desc: "Inspect dynamic channel markup rates, plans, and active schedules.",
      href: `/${locale}/channels/pricing-sync`,
      color: "text-amber-500 bg-amber-500/10",
      icon: DollarSign
    },
    {
      title: "OTA Bookings",
      desc: "Monitor incoming reservations imported from connected OTAs.",
      href: `/${locale}/channels/reservations`,
      color: "text-indigo-500 bg-indigo-500/10",
      icon: CalendarDays
    },
    {
      title: "Channel Outages",
      desc: "Manage API error logs, duplicate bookings warnings, and retries.",
      href: `/${locale}/channels/errors`,
      color: "text-rose-500 bg-rose-500/10",
      icon: AlertOctagon
    },
    {
      title: "Audit History Logs",
      desc: "Check chronological details of API requests and push summaries.",
      href: `/${locale}/channels/logs`,
      color: "text-purple-500 bg-purple-500/10",
      icon: FileCheck
    },
    {
      title: "Connection Portal",
      desc: "Resync OTA channels status and audit connection health cards.",
      href: `/${locale}/channels/providers`,
      color: "text-teal-500 bg-teal-500/10",
      icon: Globe
    },
    {
      title: "Channel Statistics",
      desc: "Analyze revenue contributions, booking splits, and error indexes.",
      href: `/${locale}/channels/reports`,
      color: "text-cyan-500 bg-cyan-500/10",
      icon: BarChart3
    }
  ]

  return (
    <PageContainer
      title="Channel Manager Console"
      description="Process multi-channel inventory updates, map room rate plans, resolve synchronization drops, and monitor OTA reservations."
      action={
        <div className="flex gap-2">
          <Button
            onClick={() => triggerMockWSEvent("ota.sync.completed")}
            className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold dark:bg-slate-100 dark:text-slate-900"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Simulate WS Sync Success
          </Button>
          <Button
            onClick={() => triggerMockWSEvent("booking.created")}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Simulate WS Reservation
          </Button>
        </div>
      }
    >
      {/* 1. KPIs Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard title="Connected OTAs" value={totalConnected} icon={Globe} />
        <KPICard title="Healthy Connections" value={healthyCount} icon={FileCheck} />
        <KPICard title="Running Sync Tasks" value={syncingCount} icon={RefreshCw} />
        <KPICard title="Failed Sync Actions" value={failedCount} icon={AlertOctagon} />
      </div>

      {/* 2. Submodules Menu Grid */}
      <div className="text-left space-y-4 mb-8">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 pl-1">
          Channel Operations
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

      {/* 3. OTA Provider Connection Overview */}
      <div className="text-left space-y-4">
        <div className="flex justify-between items-baseline">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 pl-1">
            OTA Provider Channels Status
          </h3>
          <Link
            href={`/${locale}/channels/providers`}
            className="text-[10px] font-bold text-blue-500 hover:underline flex items-center gap-1"
          >
            Connection Settings
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {providers.slice(0, 3).map((prov) => (
            <ProviderCard key={prov.id} provider={prov} />
          ))}
        </div>
      </div>
    </PageContainer>
  )
}
