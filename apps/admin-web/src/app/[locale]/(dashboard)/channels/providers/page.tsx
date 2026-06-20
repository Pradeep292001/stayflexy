"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import ProviderCard from "@/components/channels/ProviderCard"
import { useProviderStore, OTAProvider } from "@/infrastructure/store/provider-store"
import { Button } from "@smartflexi/shared-design-system"
import { PlusCircle, Globe, Link2, AlertCircle } from "lucide-react"

export default function ConnectionSettingsPortal() {
  const { providers, toggleConnection } = useProviderStore()
  const [isAdding, setIsAdding] = useState(false)
  const [channelSelect, setChannelSelect] = useState("Booking.com")
  const [apiKey, setApiKey] = useState("")

  const handleConnectChannel = (e: React.FormEvent) => {
    e.preventDefault()
    if (!apiKey) return

    // Find if provider already in mock to connect/toggle it
    const match = providers.find((p) => p.name.toLowerCase() === channelSelect.toLowerCase())
    if (match) {
      if (match.connectionStatus !== "connected") {
        toggleConnection(match.id)
      }
    }
    setApiKey("")
    setIsAdding(false)
    alert(`Connected to ${channelSelect} API endpoint. Sync active.`)
  }

  return (
    <PageContainer
      title="Connection Settings"
      description="Connect new OTA channel distribution accounts, manage API keys, toggle live sync gates, and check operational stats."
      action={
        <Button
          onClick={() => setIsAdding(!isAdding)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1"
        >
          <PlusCircle className="w-4 h-4" />
          Connect OTA Channel
        </Button>
      }
    >
      <div className="space-y-6 text-left">
        {/* Connect Channel Form */}
        {isAdding && (
          <form
            onSubmit={handleConnectChannel}
            className="p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm space-y-4 max-w-md"
          >
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-blue-500" />
              Configure OTA Credentials
            </h3>
            
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">OTA Channel Provider</label>
                <select
                  value={channelSelect}
                  onChange={(e) => setChannelSelect(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                >
                  <option value="Booking.com">Booking.com</option>
                  <option value="Expedia">Expedia</option>
                  <option value="Airbnb">Airbnb</option>
                  <option value="Agoda">Agoda</option>
                  <option value="Hostelworld">Hostelworld</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Extranet XML API Key / Token ID</label>
                <input
                  type="password"
                  required
                  placeholder="Enter API token..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                onClick={() => setIsAdding(false)}
                className="bg-transparent hover:bg-slate-100 text-slate-500 text-[10px] font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold"
              >
                Verify & Connect
              </Button>
            </div>
          </form>
        )}

        {/* Mapped Providers List */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {providers.map((p) => (
            <ProviderCard key={p.id} provider={p} />
          ))}
        </div>
      </div>
    </PageContainer>
  )
}
