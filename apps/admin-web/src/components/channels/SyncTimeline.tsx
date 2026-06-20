"use client"

import React from "react"
import { CheckCircle2, Clock, PlayCircle, Send, Globe } from "lucide-react"

export default function SyncTimeline() {
  const stages = [
    {
      title: "PMS Inventory Verification",
      desc: "All room allotments and housekeeping blocks checked locally.",
      isCompleted: true,
      icon: CheckCircle2,
      color: "text-emerald-500 border-emerald-500 bg-emerald-500/10"
    },
    {
      title: "Pricing Engine Rules Compiled",
      desc: "Applied AI price recommendation modifiers and weekday markup indexes.",
      isCompleted: true,
      icon: PlayCircle,
      color: "text-blue-500 border-blue-500 bg-blue-500/10"
    },
    {
      title: "API Payload Packaging",
      desc: "Formatted JSON payloads with mapping keys standard/deluxe room types.",
      isCompleted: true,
      icon: Send,
      color: "text-purple-500 border-purple-500 bg-purple-500/10"
    },
    {
      title: "OTA Channel Delivery Check",
      desc: "Awaiting REST API endpoint acknowledgement. WebSockets sync updates active.",
      isCompleted: false,
      icon: Globe,
      color: "text-amber-500 border-amber-500 bg-amber-500/10 animate-pulse"
    }
  ]

  return (
    <div className="bg-white dark:bg-slate-950 p-6 rounded-xl border border-slate-200 dark:border-slate-808 shadow-sm text-left">
      <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-5 flex items-center gap-2">
        <Clock className="w-4 h-4 text-blue-500" />
        Sync Pipeline Tracker
      </h3>

      <div className="relative border-l border-slate-150 dark:border-slate-800 ml-3 pl-6 space-y-6">
        {stages.map((stage, idx) => {
          const IconComponent = stage.icon
          return (
            <div key={idx} className="relative">
              {/* Dot Icon */}
              <span className={`absolute -left-[37px] top-0.5 w-6.5 h-6.5 rounded-full border-2 flex items-center justify-center transition-all ${
                stage.isCompleted ? "scale-100" : "scale-95"
              } ${stage.color}`}>
                <IconComponent className="w-3.5 h-3.5" />
              </span>

              {/* Step info */}
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {stage.title}
                </h4>
                <p className="text-[10px] text-slate-450 leading-relaxed max-w-sm">
                  {stage.desc}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
