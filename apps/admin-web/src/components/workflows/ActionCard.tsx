"use client"

import React from "react"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { Send, CheckSquare, ShieldCheck, Mail, Database, FileSpreadsheet } from "lucide-react"

interface ActionCardProps {
  actionCode: string
  name: string
  description: string
}

export default function ActionCard({ actionCode, name, description }: ActionCardProps) {
  const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    send_notification: Mail,
    create_task: CheckSquare,
    assign_housekeeping: ShieldCheck,
    update_inventory: Database,
    create_invoice: FileSpreadsheet,
    execute_webhook: Send
  }

  const IconComponent = iconMap[actionCode] || Send

  return (
    <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 hover:shadow-md transition-shadow text-left">
      <CardContent className="p-4 flex gap-3.5 items-start">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
          <IconComponent className="w-4.5 h-4.5" />
        </div>
        <div className="space-y-1 min-w-0">
          <h4 className="text-xs font-bold text-slate-850 dark:text-slate-200 truncate">{name}</h4>
          <p className="text-[10px] text-slate-450 leading-relaxed">{description}</p>
          <span className="inline-block font-mono text-[8px] text-slate-400 bg-slate-50 dark:bg-slate-900 border px-1 py-0.5 rounded uppercase font-bold mt-1">
            Action: {actionCode}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
