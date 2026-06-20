"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useWorkflowStore, Workflow } from "@/infrastructure/store/workflow-store"
import { useExecutionStore } from "@/infrastructure/store/execution-store"
import { useTriggerStore } from "@/infrastructure/store/trigger-store"
import WorkflowStatusBadge from "@/components/workflows/WorkflowStatusBadge"
import KPICard from "@/components/analytics/KPICard"
import { Card, CardContent, Button } from "@smartflexi/shared-design-system"
import {
  Sliders,
  Play,
  Sparkles,
  ArrowRight,
  PlusCircle,
  Activity,
  Calendar,
  Clock,
  Compass,
  FileText,
  FileCheck,
  AlertOctagon,
  CheckCircle,
  Zap
} from "lucide-react"

export default function AutomationDashboardConsole() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  // Load stores
  const { workflows, toggleWorkflowActive, handleWSWorkflowEvent } = useWorkflowStore()
  const { executions, handleWSExecutionEvent } = useExecutionStore()
  const { triggers } = useTriggerStore()

  // Stats
  const activeWorkflowsCount = workflows.filter((w) => w.isActive).length
  const totalExecutionsToday = executions.length
  const completedExecCount = executions.filter((e) => e.status === "completed").length
  const successRate = totalExecutionsToday > 0 ? Math.round((completedExecCount / totalExecutionsToday) * 100) : 100
  const activeTriggersCount = triggers.filter((t) => t.isActive).length

  // Simulated WS Updates
  const triggerMockWSEvent = (type: string) => {
    const randomExecId = "EX-" + Math.floor(9000 + Math.random() * 1000)
    const randomWfId = "WF-" + Math.floor(100 + Math.random() * 900)

    switch (type) {
      case "workflow.executed":
        handleWSExecutionEvent("workflow.executed", {
          id: randomExecId,
          workflowId: "WF-101",
          workflowName: "Automated Check-in Task Assignment",
          triggeredBy: "booking.checked_in",
          details: "WS Triggered Execution push success."
        })
        alert(`WS Event Sim: 'workflow.executed' logged for ${randomExecId}`)
        break

      case "workflow.failed":
        handleWSExecutionEvent("workflow.failed", {
          id: randomExecId,
          workflowId: "WF-102",
          workflowName: "Pre-Arrival Loyalty Welcome Email",
          triggeredBy: "booking.created",
          details: "API connection drop (WS simulation).",
          failureNodeId: "node-4"
        })
        alert(`WS Event Sim: 'workflow.failed' logged for ${randomExecId}`)
        break

      case "workflow.created":
        handleWSWorkflowEvent("workflow.created", {
          id: randomWfId,
          name: "WS Dynamic Booking Cleanup",
          description: "Void stale booking drafts after 10 minutes wait.",
          isActive: true,
          nodes: []
        })
        alert(`WS Event Sim: 'workflow.created' triggered for ${randomWfId}`)
        break
    }
  }

  const submodules = [
    {
      title: "Visual Builder",
      desc: "Drag, drop, and link event triggers to automated actions.",
      href: `/${locale}/workflows/builder`,
      color: "text-blue-500 bg-blue-500/10",
      icon: Sliders
    },
    {
      title: "Flow Templates",
      desc: "Clone pre-arrival email sequences, task dispatches, or review triggers.",
      href: `/${locale}/workflows/templates`,
      color: "text-purple-500 bg-purple-500/10",
      icon: Compass
    },
    {
      title: "Cron Schedules",
      desc: "Configure daily audits, weekly reports, and cron expressions.",
      href: `/${locale}/workflows/schedules`,
      color: "text-teal-500 bg-teal-500/10",
      icon: Clock
    },
    {
      title: "Executions Monitor",
      desc: "Verify execution logs, check node details, and trace steps.",
      href: `/${locale}/workflows/executions`,
      color: "text-indigo-500 bg-indigo-500/10",
      icon: Activity
    },
    {
      title: "Event Triggers",
      desc: "Manage available event triggers and webhook allocations.",
      href: `/${locale}/workflows/triggers`,
      color: "text-amber-500 bg-amber-500/10",
      icon: Zap
    },
    {
      title: "Outage Error Center",
      desc: "Check automation failure logs and trigger manual retries.",
      href: `/${locale}/workflows/logs`,
      color: "text-rose-500 bg-rose-500/10",
      icon: AlertOctagon
    },
    {
      title: "Automation Reports",
      desc: "Review execution statistics and automation time savings.",
      href: `/${locale}/workflows/reports`,
      color: "text-cyan-500 bg-cyan-500/10",
      icon: FileCheck
    }
  ]

  return (
    <PageContainer
      title="Workflows & Automation Console"
      description="Design event-driven hospitality actions, automate room clean dispatches, configure pre-arrival emails, and verify execution logs."
      action={
        <div className="flex gap-2">
          <Button
            onClick={() => triggerMockWSEvent("workflow.executed")}
            className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold dark:bg-slate-100 dark:text-slate-900"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Simulate WS Run Success
          </Button>
          <Button
            onClick={() => triggerMockWSEvent("workflow.created")}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Simulate WS Workflow
          </Button>
        </div>
      }
    >
      {/* 1. KPIs Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard title="Active Workflows" value={activeWorkflowsCount} icon={Sliders} />
        <KPICard title="Success Rate" value={`${successRate}%`} icon={CheckCircle} />
        <KPICard title="Executions Today" value={totalExecutionsToday} icon={Activity} />
        <KPICard title="Active Triggers" value={activeTriggersCount} icon={Zap} />
      </div>

      {/* 2. Submodules Menu Grid */}
      <div className="text-left space-y-4 mb-8">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 pl-1">
          Automation Submodules
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {submodules.map((item, index) => {
            const Icon = item.icon
            return (
              <Card key={index} className="hover:shadow-md transition-shadow group border border-slate-200 dark:border-slate-808">
                <CardContent className="p-4 flex flex-col justify-between h-36">
                  <div className="space-y-1.5">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${item.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">{item.title}</h4>
                    <p className="text-[10px] text-slate-450 leading-relaxed">{item.desc}</p>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <Link
                      href={item.href}
                      className="text-[9px] font-black uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1 hover:underline"
                    >
                      Open Submodule
                      <ArrowRight className="w-2.5 h-2.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* 3. Automation Workflows List */}
      <div className="text-left space-y-4">
        <div className="flex justify-between items-baseline">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 pl-1">
            Configured Workflows
          </h3>
          <Link
            href={`/${locale}/workflows/builder`}
            className="text-[10px] font-bold text-blue-500 hover:underline flex items-center gap-1"
          >
            Create New Flow
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450 text-left">
                <th className="py-3 px-4">Workflow Name</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4 text-center">Node Count</th>
                <th className="py-3 px-4">Last Modified</th>
                <th className="py-3 px-4 text-center">State Toggle</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150 dark:divide-slate-850">
              {workflows.map((wf) => (
                <tr key={wf.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors font-medium">
                  <td className="py-3.5 px-4 font-bold text-slate-850 dark:text-slate-200">{wf.name}</td>
                  <td className="py-3.5 px-4 text-slate-500 max-w-sm truncate" title={wf.description}>{wf.description}</td>
                  <td className="py-3.5 px-4 text-center font-mono font-bold">{wf.nodes.length} Nodes</td>
                  <td className="py-3.5 px-4 text-slate-450 text-[10px] font-mono">{wf.lastModified}</td>
                  <td className="py-3.5 px-4 text-center">
                    <WorkflowStatusBadge isActive={wf.isActive} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => toggleWorkflowActive(wf.id)}
                        className={`text-[9px] font-bold uppercase px-2.5 py-1 rounded border ${
                          wf.isActive
                            ? "bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/50"
                            : "bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-450 dark:border-emerald-900/50"
                        }`}
                      >
                        {wf.isActive ? "Pause" : "Resume"}
                      </button>
                      <Link
                        href={`/${locale}/workflows/builder`}
                        className="text-[9px] font-bold uppercase px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 border"
                      >
                        Open Builder
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PageContainer>
  )
}
