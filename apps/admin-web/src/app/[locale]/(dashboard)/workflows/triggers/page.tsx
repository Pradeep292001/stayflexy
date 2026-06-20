"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import TriggerCard from "@/components/workflows/TriggerCard"
import ActionCard from "@/components/workflows/ActionCard"
import { useTriggerStore } from "@/infrastructure/store/trigger-store"
import { Zap, PlayCircle } from "lucide-react"

export default function EventTriggersCatalogPage() {
  const { triggers } = useTriggerStore()

  const coreActions = [
    { code: "send_notification", name: "Send Notification (Email/SMS)", desc: "Dispatches automated email templates or text reminders to guests." },
    { code: "create_task", name: "Create Staff Task Entry", desc: "Files a task on the concierge or front-desk task board." },
    { code: "assign_housekeeping", name: "Assign Housekeeping Duties", desc: "Flags room cleaning schedules and notifies maids." },
    { code: "update_inventory", name: "Update Channel Inventory", desc: "Recalculates allotments pushes to Expedia/Booking." },
    { code: "create_invoice", name: "Generate Folio Invoice", desc: "Compiles room balances and creates draft receipt PDFs." },
    { code: "execute_webhook", name: "Trigger Developer Webhook", desc: "Delivers JSON payloads to custom server URLs." }
  ]

  return (
    <PageContainer
      title="Triggers & Actions Catalog"
      description="Inspect core hotel triggers, configure event notifications, and monitor staff task dispatches."
    >
      <div className="space-y-8 text-left">
        {/* Triggers Section */}
        <div className="space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5 pl-1">
            <Zap className="w-4.5 h-4.5 text-amber-500" />
            Events Triggers Catalog
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {triggers.map((trig) => (
              <TriggerCard key={trig.id} trigger={trig} />
            ))}
          </div>
        </div>

        {/* Actions Section */}
        <div className="space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5 pl-1">
            <PlayCircle className="w-4.5 h-4.5 text-blue-500" />
            Automated Action Library
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {coreActions.map((act) => (
              <ActionCard key={act.code} actionCode={act.code} name={act.name} description={act.desc} />
            ))}
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
