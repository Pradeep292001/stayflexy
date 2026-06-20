"use client"

import React from "react"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useTaskStore } from "@/infrastructure/store/task-store"
import { useInspectionStore } from "@/infrastructure/store/inspection-store"
import { useAssignmentStore } from "@/infrastructure/store/assignment-store"
import { useSupplyStore } from "@/infrastructure/store/supply-store"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@smartflexi/shared-design-system"
import { CheckCircle2, TrendingUp, BarChart2, ShieldCheck, UserCheck, AlertTriangle } from "lucide-react"

export default function HousekeepingReportsPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { tasks } = useTaskStore()
  const { inspections } = useInspectionStore()
  const { staff } = useAssignmentStore()
  const { supplies } = useSupplyStore()

  // 1. Calculations
  // Tasks Stats
  const totalTasks = tasks.length
  const completedTasks = tasks.filter((t) => t.status === "completed" || t.status === "verified").length
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  // Inspections Stats
  const totalAudits = inspections.length
  const passedAudits = inspections.filter((i) => i.status === "passed").length
  const passRate = totalAudits > 0 ? Math.round((passedAudits / totalAudits) * 100) : 100

  // Staff coverage
  const activeStaff = staff.filter((s) => s.status === "active").length

  // Supply alerts
  const lowStockCount = supplies.filter((s) => s.quantity <= s.minQuantity).length

  return (
    <PageContainer
      title="Housekeeping Operational Reports"
      description="Database breakdown reporting task completion levels, cleanliness audits pass rates, and resource coverages."
    >
      {/* 2. Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Task Completion Rate</span>
              <h3 className="text-2xl font-black text-blue-600">{completionRate}%</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inspection Pass Rate</span>
              <h3 className="text-2xl font-black text-green-600 dark:text-green-400">{passRate}%</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-green-500/10 text-green-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Staff Shift Coverage</span>
              <h3 className="text-2xl font-black text-slate-850 dark:text-slate-100">{activeStaff} Active</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-600">
              <UserCheck className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Critical Stock Shortages</span>
              <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400">{lowStockCount} Items</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 text-left">
        {/* Task pipeline status breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-1.5">
              <BarChart2 className="w-4.5 h-4.5 text-blue-600" />
              Tasks Pipeline Breakdown
            </CardTitle>
            <CardDescription className="text-xs">Summary of tasks distributed across pipelines.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {["pending", "assigned", "in_progress", "completed", "verified"].map((status) => {
              const count = tasks.filter((t) => t.status === status).length
              const percentage = totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0
              const colors: Record<string, string> = {
                pending: "bg-slate-400",
                assigned: "bg-blue-500",
                in_progress: "bg-amber-500",
                completed: "bg-emerald-500",
                verified: "bg-indigo-600"
              }

              return (
                <div key={status} className="space-y-1 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span className="capitalize">{status.replace("_", " ")}</span>
                    <span className="text-slate-400">{count} tasks ({percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div className={`${colors[status]} h-2 rounded-full`} style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Cleanliness audits reporting */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-1.5">
              <TrendingUp className="w-4.5 h-4.5 text-green-600" />
              Supervisor Audits breakdown
            </CardTitle>
            <CardDescription className="text-xs">Analysis of passed versus failed room cleaning inspection results.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {["passed", "failed"].map((status) => {
              const count = inspections.filter((i) => i.status === status).length
              const percentage = totalAudits > 0 ? Math.round((count / totalAudits) * 100) : 0
              const colors: Record<string, string> = {
                passed: "bg-green-600",
                failed: "bg-rose-500"
              }

              return (
                <div key={status} className="space-y-1 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span className="capitalize">{status}</span>
                    <span className="text-slate-400">{count} audits ({percentage}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div className={`${colors[status]} h-2 rounded-full`} style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>

      {/* Staff schedules and workload overview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-bold text-left">Housekeeping Team Performance Ratios</CardTitle>
          <CardDescription className="text-xs text-left">Overview of shifts scheduled and workload balances.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-500 dark:text-slate-400">
              <thead className="text-[9px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/10 border-b">
                <tr>
                  <th className="py-2.5 px-4">Staff Member</th>
                  <th className="py-2.5 px-4">Shift</th>
                  <th className="py-2.5 px-4">Weekly Roster</th>
                  <th className="py-2.5 px-4">Roster status</th>
                  <th className="py-2.5 px-4 text-right">Active Workload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {staff.map((member) => {
                  const workload = tasks.filter(
                    (t) => t.assignedStaffId === member.id && ["assigned", "in_progress"].includes(t.status)
                  ).length
                  return (
                    <tr key={member.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="py-2.5 px-4 font-bold text-slate-800 dark:text-slate-200">{member.name}</td>
                      <td className="py-2.5 px-4 capitalize">{member.shift} Shift</td>
                      <td className="py-2.5 px-4 font-mono">{member.weeklyHours} hrs/wk</td>
                      <td className="py-2.5 px-4">
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase ${member.status === "active" ? "bg-green-100 text-green-700 dark:bg-green-950/20" : "bg-slate-150 text-slate-500"}`}>
                          {member.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-black text-slate-850 dark:text-slate-100">{workload} tasks</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
