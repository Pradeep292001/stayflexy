"use client"

import React from "react"
import { AutomationTrigger, useTriggerStore } from "@/infrastructure/store/trigger-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { Bolt, Zap, Calendar, CheckCircle } from "lucide-react"

interface TriggerCardProps {
  trigger: AutomationTrigger
}

export default function TriggerCard({ trigger }: TriggerCardProps) {
  const { toggleTrigger } = useTriggerStore()

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    toggleTrigger(trigger.id)
  }

  return (
    <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 hover:shadow-md transition-shadow text-left">
      <CardContent className="p-5 flex flex-col justify-between h-36">
        <div className="space-y-1.5">
          <div className="flex justify-between items-start">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
              trigger.isActive ? "text-amber-500 bg-amber-500/10" : "text-slate-400 bg-slate-100 dark:bg-slate-900"
            }`}>
              <Zap className="w-4 h-4" />
            </div>
            
            <button
              onClick={handleToggle}
              className={`px-2 py-0.5 rounded text-[8px] font-black uppercase border transition-colors ${
                trigger.isActive
                  ? "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400"
                  : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-900 dark:text-slate-400"
              }`}
            >
              {trigger.isActive ? "Active Hook" : "Disabled"}
            </button>
          </div>

          <h4 className="text-xs font-bold text-slate-850 dark:text-slate-200">{trigger.name}</h4>
          <p className="text-[10px] text-slate-450 leading-relaxed truncate">{trigger.description}</p>
        </div>

        <div className="flex justify-between items-center pt-2 border-t border-slate-50 dark:border-slate-900 text-[10px] text-slate-400 font-mono">
          <span>Event Code: {trigger.eventCode}</span>
          <span className="font-bold">{trigger.usageCount} Fired</span>
        </div>
      </CardContent>
    </Card>
  )
}
