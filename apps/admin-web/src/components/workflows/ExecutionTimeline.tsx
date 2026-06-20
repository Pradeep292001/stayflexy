"use client"

import React from "react"
import { WorkflowExecution } from "@/infrastructure/store/execution-store"
import { CheckCircle2, AlertOctagon, RefreshCw, Send, ArrowRight } from "lucide-react"

interface ExecutionTimelineProps {
  execution: WorkflowExecution
}

export default function ExecutionTimeline({ execution }: ExecutionTimelineProps) {
  const steps = [
    {
      title: "Event Trigger Matched",
      desc: `Hook caught event trigger: ${execution.triggeredBy}`,
      isCompleted: true,
      icon: Send,
      color: "text-blue-500 border-blue-500 bg-blue-500/10"
    },
    {
      title: "Condition Rules Evaluated",
      desc: "Checking tenant filters and guest attributes matching configuration.",
      isCompleted: true,
      icon: CheckCircle2,
      color: "text-purple-500 border-purple-500 bg-purple-500/10"
    },
    {
      title: "Action Delivery Dispatched",
      desc: execution.status === "completed"
        ? "Action nodes executed. Target completed."
        : execution.status === "failed"
        ? "Action dispatcher failed during execution check."
        : "Re-routing task dispatch details.",
      isCompleted: execution.status === "completed",
      icon: execution.status === "failed" ? AlertOctagon : CheckCircle2,
      color:
        execution.status === "completed"
          ? "text-emerald-500 border-emerald-500 bg-emerald-500/10"
          : execution.status === "failed"
          ? "text-rose-500 border-rose-500 bg-rose-500/10"
          : "text-amber-500 border-amber-500 bg-amber-500/10 animate-pulse"
    }
  ]

  return (
    <div className="bg-white dark:bg-slate-950 p-6 rounded-xl border border-slate-200 dark:border-slate-808 shadow-sm text-left">
      <h3 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 mb-5 flex items-center gap-2">
        <RefreshCw className="w-4 h-4 text-blue-500" />
        Workflow Execution Steps
      </h3>

      <div className="relative border-l border-slate-150 dark:border-slate-800 ml-3 pl-6 space-y-6">
        {steps.map((step, idx) => {
          const IconComponent = step.icon
          return (
            <div key={idx} className="relative">
              {/* stepper node */}
              <span className={`absolute -left-[37px] top-0.5 w-6.5 h-6.5 rounded-full border-2 flex items-center justify-center transition-all ${
                step.isCompleted ? "scale-100" : "scale-90"
              } ${step.color}`}>
                <IconComponent className="w-3.5 h-3.5" />
              </span>

              {/* Step info */}
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {step.title}
                </h4>
                <p className="text-[10px] text-slate-450 leading-relaxed max-w-sm">
                  {step.desc}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
