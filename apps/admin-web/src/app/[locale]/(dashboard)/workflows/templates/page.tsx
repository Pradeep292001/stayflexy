"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import { useWorkflowStore, Workflow } from "@/infrastructure/store/workflow-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { Copy, Compass, Zap, Sparkles } from "lucide-react"

export default function TemplatesDirectoryPage() {
  const { addWorkflow } = useWorkflowStore()

  const templates = [
    {
      name: "VIP Guest Pre-arrival Coupon",
      desc: "Automatically checks guest loyalty tier VIP, waits 2 hours, and dispatches welcome promotion codes.",
      nodesCount: 4,
      nodes: [
        { id: "node-1", type: "trigger", label: "Booking Created", config: {}, position: { x: 50, y: 100 } },
        { id: "node-2", type: "condition", label: "Guest Tier VIP", config: {}, position: { x: 250, y: 100 } },
        { id: "node-3", type: "delay", label: "Wait 2 Hours", config: {}, position: { x: 450, y: 100 } },
        { id: "node-4", type: "action", label: "Email Welcome Voucher", config: {}, position: { x: 650, y: 100 } }
      ]
    },
    {
      name: "Housekeeper Dirty Clean Alerts",
      desc: "Fires when guest checked out. Immediately updates room status dirty and dispatches housekeeping clean tasks.",
      nodesCount: 3,
      nodes: [
        { id: "node-1", type: "trigger", label: "Booking Checked Out", config: {}, position: { x: 50, y: 100 } },
        { id: "node-2", type: "action", label: "Set Room Dirty", config: {}, position: { x: 250, y: 100 } },
        { id: "node-3", type: "action", label: "Assign Clean Task", config: {}, position: { x: 450, y: 100 } }
      ]
    },
    {
      name: "Stale Booking Draft Cleanup",
      desc: "Checks for draft bookings. Waits 15 minutes, evaluates if unpaid, and cancels reservations automatically.",
      nodesCount: 4,
      nodes: [
        { id: "node-1", type: "trigger", label: "Booking Created", config: {}, position: { x: 50, y: 100 } },
        { id: "node-2", type: "delay", label: "Wait 15 Minutes", config: {}, position: { x: 250, y: 100 } },
        { id: "node-3", type: "condition", label: "Is Balance Unpaid?", config: {}, position: { x: 450, y: 100 } },
        { id: "node-4", type: "action", label: "Cancel Reservation", config: {}, position: { x: 650, y: 100 } }
      ]
    }
  ]

  const handleCloneTemplate = (temp: typeof templates[0]) => {
    const clone: Workflow = {
      id: "WF-TEMP-" + Math.floor(100 + Math.random() * 900),
      name: `Clone: ${temp.name}`,
      description: temp.desc,
      isActive: false,
      nodes: temp.nodes as any,
      createdDate: new Date().toISOString().slice(0, 16).replace("T", " "),
      lastModified: new Date().toISOString().slice(0, 16).replace("T", " ")
    }
    addWorkflow(clone)
    alert(`Successfully cloned template: ${temp.name}. Configure node parameters in Visual Builder.`)
  }

  return (
    <PageContainer
      title="Automation Templates"
      description="Choose pre-configured automation sequences from our templates directory and clone them directly to your console."
    >
      <div className="space-y-6 text-left">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {templates.map((temp, index) => (
            <Card key={index} className="hover:shadow-md transition-shadow border border-slate-200 dark:border-slate-808 flex flex-col justify-between h-44 group">
              <CardContent className="p-5 flex flex-col justify-between h-full">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-start">
                    <span className="inline-block px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[8px] font-extrabold uppercase tracking-wider">
                      {temp.nodesCount} Nodes Flow
                    </span>
                    <Compass className="w-4.5 h-4.5 text-slate-350 dark:text-slate-650" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-250">{temp.name}</h4>
                  <p className="text-[10px] text-slate-450 leading-relaxed leading-normal">{temp.desc}</p>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => handleCloneTemplate(temp)}
                    className="text-[9px] font-black uppercase text-blue-600 dark:text-blue-450 flex items-center gap-1 hover:underline"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Clone Template
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </PageContainer>
  )
}
