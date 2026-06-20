"use client"

import React from "react"
import { Zap, Sliders, Clock, PlayCircle } from "lucide-react"

interface NodePaletteProps {
  onAddNode: (type: "trigger" | "condition" | "delay" | "action", label: string) => void
}

export default function NodePalette({ onAddNode }: NodePaletteProps) {
  const categories = [
    {
      title: "Triggers (Events)",
      type: "trigger" as const,
      color: "text-amber-500 bg-amber-500/10",
      items: [
        { label: "Booking Created", code: "booking.created" },
        { label: "Guest Checked In", code: "booking.checked_in" },
        { label: "Guest Checked Out", code: "booking.checked_out" },
        { label: "Payment Completed", code: "payment.completed" }
      ]
    },
    {
      title: "Conditions (Rules)",
      type: "condition" as const,
      color: "text-purple-500 bg-purple-500/10",
      items: [
        { label: "Guest Tier Check", code: "guest_tier_vip" },
        { label: "Room Class Check", code: "room_class_pre" },
        { label: "Due Balance > 0", code: "balance_gt_zero" }
      ]
    },
    {
      title: "Delays (Timing)",
      type: "delay" as const,
      color: "text-teal-500 bg-teal-500/10",
      items: [
        { label: "Wait 15 Minutes", code: "wait_15" },
        { label: "Wait 2 Hours", code: "wait_120" },
        { label: "Wait 1 Day", code: "wait_1440" }
      ]
    },
    {
      title: "Actions (Operations)",
      type: "action" as const,
      color: "text-blue-500 bg-blue-500/10",
      items: [
        { label: "Send Email Notification", code: "send_notification" },
        { label: "Create Task Entry", code: "create_task" },
        { label: "Assign Housekeeping", code: "assign_housekeeping" },
        { label: "Execute External Webhook", code: "execute_webhook" }
      ]
    }
  ]

  const categoryIcons = {
    trigger: Zap,
    condition: Sliders,
    delay: Clock,
    action: PlayCircle
  }

  return (
    <div className="bg-white dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm text-left space-y-4">
      <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-250 flex items-center gap-1.5 pb-2 border-b">
        <Sliders className="w-4 h-4 text-blue-500" />
        Automation Node Palette
      </h3>

      <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
        {categories.map((cat, idx) => {
          const Icon = categoryIcons[cat.type]
          return (
            <div key={idx} className="space-y-2">
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1">
                <Icon className="w-3.5 h-3.5" />
                {cat.title}
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {cat.items.map((item, itemIdx) => (
                  <button
                    key={itemIdx}
                    onClick={() => onAddNode(cat.type, item.label)}
                    className="flex items-center gap-2 p-2 rounded border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-400 text-xs font-bold transition-all text-slate-850 dark:text-slate-200 select-none text-left"
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${cat.type === "trigger" ? "bg-amber-500" : cat.type === "condition" ? "bg-purple-500" : cat.type === "delay" ? "bg-teal-500" : "bg-blue-500"}`} />
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
