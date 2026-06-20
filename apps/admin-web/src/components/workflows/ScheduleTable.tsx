"use client"

import React, { useState } from "react"
import { useScheduleStore, AutomationSchedule } from "@/infrastructure/store/schedule-store"
import { useWorkflowStore } from "@/infrastructure/store/workflow-store"
import { Button } from "@smartflexi/shared-design-system"
import { Search, Plus, Trash2, Calendar, Clock, CheckCircle } from "lucide-react"

export default function ScheduleTable() {
  const { schedules, addSchedule, deleteSchedule, toggleScheduleActive } = useScheduleStore()
  const { workflows } = useWorkflowStore()

  const [searchTerm, setSearchTerm] = useState("")
  const [isAdding, setIsAdding] = useState(false)

  // Form states
  const [name, setName] = useState("")
  const [workflowId, setWorkflowId] = useState("")
  const [cronExpression, setCronExpression] = useState("0 0 * * *")

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !workflowId) return

    const selectedWf = workflows.find((w) => w.id === workflowId)
    const newSchedule: AutomationSchedule = {
      id: "SCH-" + Math.floor(300 + Math.random() * 700),
      name,
      workflowId,
      workflowName: selectedWf ? selectedWf.name : "Automation Workflow",
      cronExpression,
      isActive: true,
      lastTriggered: null,
      nextTriggered: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16).replace("T", " ")
    }

    addSchedule(newSchedule)
    setName("")
    setWorkflowId("")
    setCronExpression("0 0 * * *")
    setIsAdding(false)
    alert(`Cron schedule ${newSchedule.id} created!`)
  }

  // Filter schedules
  const filteredSchedules = schedules.filter((s) => {
    return (
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.cronExpression.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.workflowName.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })

  return (
    <div className="space-y-4 text-left">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-808 shadow-sm">
        <div className="relative w-full sm:max-w-xs">
          <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search cron schedules..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-medium placeholder-slate-400"
          />
        </div>

        <Button
          onClick={() => setIsAdding(!isAdding)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold py-2 flex items-center gap-1 w-full sm:w-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Schedule
        </Button>
      </div>

      {/* Add Schedule Form */}
      {isAdding && (
        <form
          onSubmit={handleCreateSchedule}
          className="p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm space-y-4 max-w-xl"
        >
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-blue-500" />
            New Cron Schedule Setup
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Schedule Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Weekly Room Clean Recap"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Target Workflow</label>
              <select
                value={workflowId}
                onChange={(e) => setWorkflowId(e.target.value)}
                required
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
              >
                <option value="">-- Choose Workflow --</option>
                {workflows.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Cron Expression</label>
              <input
                type="text"
                required
                placeholder="e.g. 0 0 * * *"
                value={cronExpression}
                onChange={(e) => setCronExpression(e.target.value)}
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              onClick={() => setIsAdding(false)}
              className="bg-transparent hover:bg-slate-100 text-slate-500 text-[10px] font-bold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold"
            >
              Save Schedule
            </Button>
          </div>
        </form>
      )}

      {/* Schedules Table */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
              <th className="py-3 px-4">Schedule Reference</th>
              <th className="py-3 px-4">Schedule Name</th>
              <th className="py-3 px-4">Cron Expression</th>
              <th className="py-3 px-4">Target Workflow</th>
              <th className="py-3 px-4 text-center">Last Run</th>
              <th className="py-3 px-4 text-center">Next Run</th>
              <th className="py-3 px-4 text-center">State Toggle</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-150 dark:divide-slate-850">
            {filteredSchedules.map((s) => (
              <tr
                key={s.id}
                className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors font-medium"
              >
                <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-250">
                  {s.id}
                </td>
                <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-200">
                  {s.name}
                </td>
                <td className="py-3 px-4 font-mono text-blue-600 dark:text-blue-450 font-bold">{s.cronExpression}</td>
                <td className="py-3 px-4 text-slate-550 dark:text-slate-350">{s.workflowName}</td>
                <td className="py-3 px-4 text-center font-mono text-[10px] text-slate-450">{s.lastTriggered || "—"}</td>
                <td className="py-3 px-4 text-center font-mono text-[10px] text-slate-450">{s.nextTriggered}</td>
                <td className="py-3 px-4 text-center">
                  <button
                    onClick={() => toggleScheduleActive(s.id)}
                    className={`px-2 py-0.5 rounded text-[8px] font-black uppercase border transition-colors ${
                      s.isActive
                        ? "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400"
                        : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-900 dark:text-slate-400"
                    }`}
                  >
                    {s.isActive ? "Running" : "Paused"}
                  </button>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => deleteSchedule(s.id)}
                    className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 transition-colors"
                    title="Delete schedule"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
