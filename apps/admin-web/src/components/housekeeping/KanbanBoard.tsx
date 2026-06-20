import React from "react"
import { useTaskStore, HousekeepingTask } from "@/infrastructure/store/task-store"
import { useAssignmentStore } from "@/infrastructure/store/assignment-store"
import { Card, CardHeader, CardTitle, CardContent } from "@smartflexi/shared-design-system"
import { ArrowRight, ArrowLeft, User, Calendar, Play, CheckSquare } from "lucide-react"
import PriorityBadge from "./PriorityBadge"
import StatusBadge from "./StatusBadge"

export default function KanbanBoard() {
  const { tasks, updateTaskStatus } = useTaskStore()
  const { staff } = useAssignmentStore()

  const columns: HousekeepingTask["status"][] = ["pending", "assigned", "in_progress", "completed", "verified"]

  const getColTasks = (col: HousekeepingTask["status"]) => {
    return tasks.filter((t) => t.status === col)
  }

  const handleMoveTask = (id: string, currentStatus: HousekeepingTask["status"], direction: "next" | "prev") => {
    const transitions: Record<HousekeepingTask["status"], HousekeepingTask["status"]> = {
      pending: "assigned",
      assigned: "in_progress",
      in_progress: "completed",
      completed: "verified",
      verified: "verified"
    }

    const rollbacks: Record<HousekeepingTask["status"], HousekeepingTask["status"]> = {
      pending: "pending",
      assigned: "pending",
      in_progress: "assigned",
      completed: "in_progress",
      verified: "completed"
    }

    const nextStatus = direction === "next" ? transitions[currentStatus] : rollbacks[currentStatus]
    updateTaskStatus(id, nextStatus)

    // WS Event trigger
    window.dispatchEvent(new CustomEvent("ws-event-received", {
      detail: { type: "housekeeping.task.status.updated", payload: { id, status: nextStatus } }
    }))
  }

  const columnHeaders: Record<HousekeepingTask["status"], string> = {
    pending: "Pending Registry",
    assigned: "Assigned Jobs",
    in_progress: "Cleaning In Progress",
    completed: "Cleaned Awaiting Review",
    verified: "Verified & Ready"
  }

  const colColors: Record<HousekeepingTask["status"], string> = {
    pending: "bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-200 dark:border-slate-800",
    assigned: "bg-blue-500/10 text-blue-600 border-blue-200 dark:border-blue-900/50",
    in_progress: "bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-900/50",
    completed: "bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-900/50",
    verified: "bg-indigo-500/10 text-indigo-600 border-indigo-200 dark:border-indigo-900/50"
  }

  return (
    <div className="space-y-6 text-left">
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {columns.map((col) => {
          const colTasks = getColTasks(col)
          return (
            <div key={col} className="space-y-3">
              {/* Column header status */}
              <div className={`flex justify-between items-center py-2 px-3 rounded-lg border ${colColors[col]}`}>
                <span className="text-[10px] font-black uppercase tracking-wider">{columnHeaders[col]}</span>
                <span className="text-xs font-bold bg-white dark:bg-slate-900 border px-1.5 py-0.5 rounded">
                  {colTasks.length}
                </span>
              </div>

              {/* Column tasks cards list */}
              <div className="space-y-2 max-h-[550px] overflow-y-auto pr-1">
                {colTasks.length === 0 ? (
                  <p className="text-center py-8 text-[10px] text-slate-450 italic">No tasks in this lane.</p>
                ) : (
                  colTasks.map((task) => {
                    const assigned = staff.find((s) => s.id === task.assignedStaffId)
                    return (
                      <Card key={task.id} className="border bg-white dark:bg-slate-950 shadow-sm relative group">
                        <CardContent className="p-3 space-y-2 text-left">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                              Room {task.roomNumber}
                            </span>
                            <PriorityBadge priority={task.priority} />
                          </div>

                          <div className="space-y-0.5">
                            <h4 className="text-[11px] font-bold text-slate-700 dark:text-slate-350">{task.title}</h4>
                            <p className="text-[10px] text-slate-450 line-clamp-2">{task.description}</p>
                          </div>

                          {/* Footer information */}
                          <div className="flex items-center justify-between pt-1.5 border-t border-slate-50 dark:border-slate-900 text-[9px] text-slate-450">
                            <div className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              <span>{assigned ? assigned.name.split(" ")[0] : "Unassigned"}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>{task.dueDate.split(" ")[1] || task.dueDate}</span>
                            </div>
                          </div>

                          {/* Step transitions arrows */}
                          <div className="flex justify-between items-center pt-2 gap-2">
                            <button
                              disabled={col === "pending"}
                              onClick={() => handleMoveTask(task.id, task.status, "prev")}
                              className="w-1/2 flex items-center justify-center gap-0.5 py-1 rounded border hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-40 disabled:pointer-events-none transition-colors text-[9px] font-bold"
                            >
                              <ArrowLeft className="w-3 h-3" />
                              Prev
                            </button>
                            <button
                              disabled={col === "verified"}
                              onClick={() => handleMoveTask(task.id, task.status, "next")}
                              className="w-1/2 flex items-center justify-center gap-0.5 py-1 bg-slate-900 dark:bg-slate-100 dark:text-slate-900 text-white rounded hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-40 disabled:pointer-events-none transition-colors text-[9px] font-bold"
                            >
                              Next
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
