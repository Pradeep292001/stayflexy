"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import { useChannelStore, ActiveChannel } from "@/infrastructure/store/channel-store"
import { useSyncStore, SyncRecord } from "@/infrastructure/store/sync-store"
import { Card, CardHeader, CardTitle, CardContent, Button } from "@smartflexi/shared-design-system"
import { DollarSign, Percent, RefreshCw, CheckCircle, Sliders } from "lucide-react"

export default function PricingSyncPage() {
  const { activeChannels, updateRateMultiplier } = useChannelStore()
  const { logSyncRecord } = useSyncStore()

  const [isSyncing, setIsSyncing] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingMultiplier, setEditingMultiplier] = useState<number>(1)

  // Rate plans definitions
  const ratePlans = [
    { name: "Standard Daily Rate Plan", code: "RP-STANDARD", baseRate: 150 },
    { name: "Non-Refundable Discount", code: "RP-NONREF", baseRate: 135 },
    { name: "Weekend Special Promo", code: "RP-WEEKEND", baseRate: 180 }
  ]

  const handleStartEdit = (channel: ActiveChannel) => {
    setEditingId(channel.id)
    setEditingMultiplier(channel.rateMultiplier)
  }

  const handleSaveMultiplier = (id: string) => {
    updateRateMultiplier(id, editingMultiplier)
    setEditingId(null)

    // Log sync update
    const chan = activeChannels.find((c) => c.id === id)
    if (chan) {
      logSyncRecord({
        id: "SYN-" + Math.floor(8000 + Math.random() * 1000),
        providerId: chan.providerId,
        providerName: chan.channelName,
        syncType: "pricing",
        status: "completed",
        details: `Updated channel multiplier to ${editingMultiplier}x. Pushed recalculated rates.`,
        timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
      })
    }
    alert("Pricing multiplier updated. Sync payload delivered.")
  }

  const handlePushRates = () => {
    setIsSyncing(true)
    setTimeout(() => {
      activeChannels.forEach((c) => {
        logSyncRecord({
          id: "SYN-" + Math.floor(8000 + Math.random() * 1000),
          providerId: c.providerId,
          providerName: c.channelName,
          syncType: "pricing",
          status: "completed",
          details: "Pushed pricing structures standard/non-refundable rates.",
          timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
        })
      })
      setIsSyncing(false)
      alert("Pricing rate plans pushed successfully to all online channels.")
    }, 1000)
  }

  return (
    <PageContainer
      title="Pricing Sync Console"
      description="Inspect local rate plan configurations, audit active channel markup percentages, and verify rate synchronizations."
      action={
        <Button
          onClick={handlePushRates}
          disabled={isSyncing}
          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
          {isSyncing ? "Syncing Pricing..." : "Sync Rate Plans"}
        </Button>
      }
    >
      <div className="space-y-6 text-left">
        {/* Channel Pricing Multipliers */}
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-850">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Percent className="w-4 h-4 text-blue-500" />
              Active Pricing Channel Modifiers
            </h3>
          </div>

          <div className="divide-y divide-slate-150 dark:divide-slate-850 text-xs">
            {activeChannels.map((chan) => (
              <div key={chan.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/20 dark:hover:bg-slate-900/10">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-850 dark:text-slate-200">{chan.channelName}</h4>
                    <span className="font-mono text-[9px] text-slate-400 bg-slate-100 dark:bg-slate-900 px-1 py-0.5 rounded">
                      {chan.id}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500">Connected Plans: {chan.connectedRatePlans.join(", ")}</p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="block text-[8px] font-bold uppercase text-slate-400">Rate Markup</span>
                    {editingId === chan.id ? (
                      <div className="flex items-center gap-1.5 mt-1">
                        <input
                          type="number"
                          min="0.5"
                          max="2.5"
                          step="0.01"
                          value={editingMultiplier}
                          onChange={(e) => setEditingMultiplier(parseFloat(e.target.value) || 1)}
                          className="w-16 px-2 py-1 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs font-bold text-right"
                        />
                        <Button
                          onClick={() => handleSaveMultiplier(chan.id)}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold px-2 py-1"
                        >
                          Save
                        </Button>
                        <Button
                          onClick={() => setEditingId(null)}
                          className="bg-transparent text-slate-500 hover:bg-slate-100 text-[10px] px-2 py-1"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 mt-1">
                        <span className="font-mono font-black text-slate-800 dark:text-slate-150">
                          {Math.round((chan.rateMultiplier - 1) * 100)}% Markup ({chan.rateMultiplier}x)
                        </span>
                        <Button
                          onClick={() => handleStartEdit(chan)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 text-[10px] font-bold py-1 px-2.5"
                        >
                          Edit
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Matrix Calculations */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-808 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-blue-500" />
              Calculated Channel Pricing Matrix
            </h3>

            <div className="overflow-x-auto text-xs">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450 text-left">
                    <th className="py-2.5 px-4">Rate Plan</th>
                    <th className="py-2.5 px-4 text-right">Base PMS Rate</th>
                    {activeChannels.map((c) => (
                      <th key={c.id} className="py-2.5 px-4 text-right">{c.channelName}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                  {ratePlans.map((plan) => (
                    <tr key={plan.code} className="hover:bg-slate-50/20 dark:hover:bg-slate-900/10">
                      <td className="py-3 px-4 font-bold text-slate-850 dark:text-slate-200">{plan.name}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-500 font-mono">${plan.baseRate}</td>
                      {activeChannels.map((chan) => (
                        <td key={chan.id} className="py-3 px-4 text-right font-black font-mono text-blue-600 dark:text-blue-400">
                          ${Math.round(plan.baseRate * chan.rateMultiplier)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-1 p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1">
              <Sliders className="w-4 h-4 text-blue-500" />
              Markup Formula Guide
            </h4>
            <p className="text-xs text-slate-450 leading-relaxed">
              Channel pricing matches: <span className="font-mono font-bold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900 p-0.5 border rounded">Base Rate * Markup Multiplier</span>. Changes are immediately synced.
            </p>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
