"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import { useSyncStore, SyncRecord } from "@/infrastructure/store/sync-store"
import { useProviderStore } from "@/infrastructure/store/provider-store"
import { Card, CardHeader, CardTitle, CardContent, Button } from "@smartflexi/shared-design-system"
import { Database, RefreshCw, CheckCircle2, CloudLightning, Calendar } from "lucide-react"

export default function InventorySyncPage() {
  const { logSyncRecord } = useSyncStore()
  const { providers } = useProviderStore()
  
  const [isSyncing, setIsSyncing] = useState(false)

  // Mock allotments across dates
  const dates = ["Jun 14", "Jun 15", "Jun 16", "Jun 17", "Jun 18"]
  const allotments = [
    { name: "Standard Queen Room", code: "RT-STANDARD", values: [8, 8, 7, 5, 6] },
    { name: "Deluxe Suite Room", code: "RT-DELUXE", values: [4, 4, 3, 2, 4] },
    { name: "Presidential Luxury Suite", code: "RT-PRE presidential", values: [2, 1, 1, 1, 2] }
  ]

  const handleForceSync = () => {
    setIsSyncing(true)
    
    // Log sync record for each connected provider
    const connected = providers.filter((p) => p.connectionStatus === "connected")
    
    setTimeout(() => {
      connected.forEach((p) => {
        const rec: SyncRecord = {
          id: "SYN-" + Math.floor(8000 + Math.random() * 1000),
          providerId: p.id,
          providerName: p.name,
          syncType: "inventory",
          status: "completed",
          details: "Forced full PMS inventory allotments update push success.",
          timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
        }
        logSyncRecord(rec)
      })

      setIsSyncing(false)
      alert("PMS allotments pushed successfully to all online OTA channels.")
    }, 1200)
  }

  return (
    <PageContainer
      title="Inventory Sync Console"
      description="Inspect current PMS allotments, update real-time room inventory availability, and push manual force updates."
      action={
        <Button
          onClick={handleForceSync}
          disabled={isSyncing}
          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
          {isSyncing ? "Syncing Allotments..." : "Force Sync Inventory"}
        </Button>
      }
    >
      <div className="space-y-6 text-left">
        {/* Allotments Grid Card */}
        <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808">
          <CardHeader className="p-5 pb-0">
            <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Database className="w-4 h-4 text-blue-500" />
              Room Type Allotment Matrix
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
                    <th className="py-3 px-4 text-left">Room Type</th>
                    <th className="py-3 px-4 font-mono">Room Code</th>
                    {dates.map((date) => (
                      <th key={date} className="py-3 px-4 text-center">
                        <span className="flex items-center justify-center gap-1 font-mono">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {date}
                        </span>
                      </th>
                    ))}
                    <th className="py-3 px-4 text-center">OTA Sync State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 dark:divide-slate-850">
                  {allotments.map((item) => (
                    <tr key={item.code} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors font-medium">
                      <td className="py-4 px-4 font-bold text-slate-850 dark:text-slate-200">{item.name}</td>
                      <td className="py-4 px-4 font-mono text-slate-400">{item.code}</td>
                      {item.values.map((val, idx) => (
                        <td key={idx} className="py-4 px-4 text-center">
                          <span className="inline-block px-2.5 py-1 rounded bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-mono font-bold border">
                            {val} left
                          </span>
                        </td>
                      ))}
                      <td className="py-4 px-4 text-center">
                        <span className="inline-flex items-center gap-1 text-[9px] uppercase font-extrabold text-emerald-500 bg-emerald-55/10 border border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/50 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" />
                          Synced
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Sync details panel */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1">
              <CloudLightning className="w-4 h-4 text-blue-500" />
              Automated Operations Summary
            </h4>
            <p className="text-xs text-slate-450 leading-relaxed">
              Every booking created triggers an automatic occupancy update. Inventory sync handles event deduplication, preventing concurrent check-in allocation locks from creating room overbooking conflicts.
            </p>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
