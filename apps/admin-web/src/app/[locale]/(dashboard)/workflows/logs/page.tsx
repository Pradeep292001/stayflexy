"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import ExecutionTimeline from "@/components/workflows/ExecutionTimeline"
import { useExecutionStore, WorkflowExecution } from "@/infrastructure/store/execution-store"
import { AlertOctagon, Terminal, PlayCircle, Eye, AlertTriangle } from "lucide-react"

export default function OutagesFailureLogsPage() {
  const { executions } = useExecutionStore()
  
  const failedExecutions = executions.filter((e) => e.status === "failed")
  const [selectedExecId, setSelectedExecId] = useState<string>(failedExecutions[0]?.id || "")
  
  const currentExec = failedExecutions.find((e) => e.id === selectedExecId)

  return (
    <PageContainer
      title="Outages & Node Failures"
      description="Inspect execution node errors, identify failing endpoints, and audit REST API timeout responses."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start text-left">
        {/* Left Column: Failed executions index */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-850 flex items-center gap-1.5">
              <AlertOctagon className="w-4.5 h-4.5 text-rose-500" />
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-250">
                Failing Node Executions
              </h3>
            </div>

            <div className="divide-y divide-slate-150 dark:divide-slate-850 text-xs">
              {failedExecutions.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  Zero node failure events logged. All pipelines running healthy.
                </div>
              ) : (
                failedExecutions.map((exec) => (
                  <div
                    key={exec.id}
                    onClick={() => setSelectedExecId(exec.id)}
                    className={`p-4 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/20 dark:hover:bg-slate-900/10 transition-colors ${
                      selectedExecId === exec.id ? "bg-slate-50 dark:bg-slate-900/40 border-l-4 border-l-rose-500 pl-3" : ""
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-800 dark:text-slate-250 truncate">{exec.workflowName}</h4>
                        <span className="font-mono text-[9px] text-slate-450 bg-slate-100 dark:bg-slate-900 px-1 py-0.5 rounded">
                          {exec.id}
                        </span>
                      </div>
                      <p className="text-[10px] text-rose-500 font-medium truncate">{exec.details}</p>
                    </div>

                    <button className="p-1 rounded text-slate-400 hover:text-blue-500">
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Execution steps timeline tracker */}
        <div className="lg:col-span-1 space-y-6">
          {currentExec ? (
            <>
              <ExecutionTimeline execution={currentExec} />
              
              <div className="p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-200 flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-rose-500" />
                  Terminal Node Stack Trace
                </h4>
                <div className="p-3.5 rounded bg-slate-900 text-[10px] text-slate-100 font-mono leading-relaxed space-y-1 border">
                  <div>ERROR [Node: {currentExec.failureNodeId || "N/A"}]</div>
                  <div>Status Code: 504 Gateway Timeout</div>
                  <div className="text-rose-400">Exception: API payload dispatch timeout.</div>
                </div>
              </div>
            </>
          ) : (
            <div className="p-6 text-center text-slate-400 bg-white dark:bg-slate-950 border rounded-xl text-xs">
              Select a failed execution trace from the list to inspect node details.
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  )
}
