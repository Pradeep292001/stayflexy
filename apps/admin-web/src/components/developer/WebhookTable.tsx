"use client"

import React, { useState } from "react"
import { useWebhookStore, WebhookEndpoint } from "@/infrastructure/store/webhook-store"
import { Button } from "@smartflexi/shared-design-system"
import WebhookStatusBadge from "./WebhookStatusBadge"
import { Plus, Trash2, Globe, Link2, Key, Info } from "lucide-react"

export default function WebhookTable() {
  const { endpoints, addEndpoint, removeEndpoint, toggleEndpointActive } = useWebhookStore()
  
  const [isAdding, setIsAdding] = useState(false)
  const [url, setUrl] = useState("")
  const [description, setDescription] = useState("")
  const [selectedEvents, setSelectedEvents] = useState<string[]>(["booking.created"])

  const availableEvents = ["booking.created", "booking.checked_in", "booking.checked_out", "payment.completed", "room.cleaned", "inventory.updated"]

  const handleCreateEndpoint = (e: React.FormEvent) => {
    e.preventDefault()
    if (!url || selectedEvents.length === 0) return

    const newEndpoint: WebhookEndpoint = {
      id: "wh_" + Math.floor(100 + Math.random() * 900),
      url,
      status: "active",
      secretSignature: "whsec_" + Math.random().toString(36).substring(2, 15),
      events: selectedEvents,
      description: description || "Custom developer webhook endpoint."
    }

    addEndpoint(newEndpoint)
    setUrl("")
    setDescription("")
    setSelectedEvents(["booking.created"])
    setIsAdding(false)
    alert(`Webhook endpoint added! Secret signature generated: ${newEndpoint.secretSignature}`)
  }

  const handleToggleEvent = (event: string) => {
    if (selectedEvents.includes(event)) {
      setSelectedEvents(selectedEvents.filter((ev) => ev !== event))
    } else {
      setSelectedEvents([...selectedEvents, event])
    }
  }

  return (
    <div className="space-y-4 text-left">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-808 shadow-sm">
        <div className="space-y-0.5">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-100 flex items-center gap-1.5">
            <Globe className="w-4 h-4 text-blue-500" />
            Registered Webhook Receivers
          </h3>
          <p className="text-[10px] text-slate-450">
            Configure HTTP POST URL destinations to receive real-time JSON event notifications.
          </p>
        </div>

        <Button
          onClick={() => setIsAdding(!isAdding)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold py-2 flex items-center gap-1.5 w-full sm:w-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Webhook Endpoint
        </Button>
      </div>

      {/* Add Webhook Form */}
      {isAdding && (
        <form
          onSubmit={handleCreateEndpoint}
          className="p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm space-y-4 max-w-xl"
        >
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Configure Webhook Receiver
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Target Endpoint URL</label>
              <input
                type="url"
                required
                placeholder="https://yourserver.com/webhook"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-808 focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Description / Notes</label>
              <input
                type="text"
                placeholder="e.g. Sync checks with internal dashboard integrations."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-808 focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Event Subscriptions Checkboxes */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-slate-450 uppercase">Subscribed Event Triggers</label>
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 dark:bg-slate-900 border rounded-lg">
                {availableEvents.map((ev) => (
                  <label key={ev} className="flex items-center gap-2 select-none cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedEvents.includes(ev)}
                      onChange={() => handleToggleEvent(ev)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="font-mono text-[10px]">{ev}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              onClick={() => setIsAdding(false)}
              className="bg-transparent hover:bg-slate-100 text-slate-500 text-[10px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white text-[10px]"
            >
              Register URL
            </Button>
          </div>
        </form>
      )}

      {/* Endpoints List */}
      <div className="grid grid-cols-1 gap-4">
        {endpoints.map((ep) => (
          <div
            key={ep.id}
            className="p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-sm transition-all"
          >
            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-250 truncate max-w-sm" title={ep.url}>
                  {ep.url}
                </h4>
                <span className="font-mono text-[9px] text-slate-400 bg-slate-100 dark:bg-slate-900 px-1 py-0.5 rounded">
                  {ep.id}
                </span>
                <WebhookStatusBadge status={ep.status} />
              </div>
              
              <p className="text-[10px] text-slate-450 leading-relaxed">{ep.description}</p>
              
              {/* Event tags */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {ep.events.map((ev) => (
                  <span
                    key={ev}
                    className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900 text-slate-650 dark:text-slate-400 text-[9px] font-mono border"
                  >
                    {ev}
                  </span>
                ))}
              </div>
            </div>

            {/* Secret key signature & Delete */}
            <div className="flex flex-col items-end gap-2.5 shrink-0 self-stretch justify-between">
              <div className="text-right space-y-0.5">
                <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 justify-end">
                  <Key className="w-2.5 h-2.5" /> Sign Secret Signature
                </span>
                <span className="font-mono text-[10px] text-slate-500">{ep.secretSignature}</span>
              </div>
              <div className="flex gap-2.5">
                <button
                  onClick={() => toggleEndpointActive(ep.id)}
                  className={`text-[9px] font-black uppercase px-2 py-1 rounded border transition-colors ${
                    ep.status === "active"
                      ? "bg-rose-55/10 text-rose-600 border-rose-200 dark:bg-rose-950/20"
                      : "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20"
                  }`}
                >
                  {ep.status === "active" ? "Pause" : "Activate"}
                </button>
                <button
                  onClick={() => removeEndpoint(ep.id)}
                  className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500"
                  title="Remove endpoint"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
