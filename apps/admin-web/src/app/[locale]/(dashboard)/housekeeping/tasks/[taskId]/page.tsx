"use client"

import React, { use } from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import TaskTimeline from "@/components/housekeeping/TaskTimeline"
import { useTaskStore, HousekeepingTask } from "@/infrastructure/store/task-store"
import { useAssignmentStore } from "@/infrastructure/store/assignment-store"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@smartflexi/shared-design-system"
import { ChevronLeft, Edit2, Trash2, ArrowRight, User, Calendar } from "lucide-react"
import PriorityBadge from "@/components/housekeeping/PriorityBadge"

interface TaskDetailsPageProps {
  params: Promise<{ taskId: string }>
}

export default function HousekeepingTaskDetailsPage({ params }: TaskDetailsPageProps) {
  const { taskId } = use(params)
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"

  const { tasks, updateTaskStatus, assignTask, deleteTask } = useTaskStore()
  const { staff } = useAssignmentStore()

  const task = tasks.find((t) => t.id === taskId)

  if (!task) {
    return (
      <PageContainer title="Task Details" description="Inspect housekeeping task.">
        <div className="text-center py-12 text-slate-400">
          <p>Housekeeping Task ID {taskId} not found in database.</p>
          <button onClick={() => router.push(`/${locale}/housekeeping/tasks`)} className="mt-4 text-xs text-blue-500 hover:underline">
            Return to Tasks Registry
          </button>
        </div>
      </PageContainer>
    )
  }

  const assignedStaff = staff.find((s) => s.id === task.assignedStaffId)

  const handleNextStatus = () => {
    const transitions: Record<HousekeepingTask["status"], HousekeepingTask["status"]> = {
      pending: "assigned",
      assigned: "in_progress",
      in_progress: "completed",
      completed: "verified",
      verified: "verified"
    }
    updateTaskStatus(task.id, transitions[task.status])

    // WS Event dispatch
    window.dispatchEvent(new CustomEvent("ws-event-received", {
      detail: { type: "housekeeping.task.status.updated", payload: { id: task.id, status: transitions[task.status] } }
    }))
  }

  const handleDelete = () => {
    if (confirm(`Remove task ${task.id} permanently?`)) {
      deleteTask(task.id)
      router.push(`/${locale}/housekeeping/tasks`)
    }
  }

  return (
    <PageContainer
      title={`Task Details: ${task.id}`}
      description="Inspect task checklist details, assign housekeepers, and track clean timeline progress."
      action={
        <div className="flex gap-2">
          {/* Back button */}
          <button
            onClick={() => router.push(`/${locale}/housekeeping/tasks`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back to Registry
          </button>

          {/* Delete button */}
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-200 dark:border-red-950/40 bg-red-50/20 text-red-600 dark:text-red-400 hover:bg-red-50 hover:text-red-700 text-xs font-semibold shadow-sm transition-colors focus:outline-none"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove Task
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Left column: Details info */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-sm font-bold">Cleaning Specification</CardTitle>
                  <CardDescription className="text-xs">Room details, priorities, and assigned specifications.</CardDescription>
                </div>
                <div className="flex gap-1.5">
                  <PriorityBadge priority={task.priority} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border grid grid-cols-2 gap-4">
                <div>
                  <span className="block text-[8px] font-extrabold uppercase text-slate-400">Target Room</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100">Room {task.roomNumber}</span>
                </div>
                <div>
                  <span className="block text-[8px] font-extrabold uppercase text-slate-400">Due Schedule</span>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{task.dueDate}</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[8px] font-extrabold uppercase text-slate-400">Task Title</span>
                <h3 className="text-xs font-bold text-slate-850 dark:text-slate-200">{task.title}</h3>
              </div>

              <div className="space-y-1">
                <span className="block text-[8px] font-extrabold uppercase text-slate-400">Description / Instructions</span>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{task.description}</p>
              </div>

              {/* Staff and operations selectors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Assigned Housekeeper</label>
                  <div className="flex items-center gap-2 mt-1">
                    <select
                      value={task.assignedStaffId || ""}
                      onChange={(e) => assignTask(task.id, e.target.value || null)}
                      className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    >
                      <option value="">Unassigned</option>
                      {staff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Status Operations</label>
                  {task.status !== "verified" ? (
                    <button
                      onClick={handleNextStatus}
                      className="w-full mt-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 text-xs font-bold uppercase transition-colors"
                    >
                      Advance Status to Next Step
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <div className="mt-1 py-1.5 px-3 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold text-center">
                      Verified & Cleared
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column: Stepper Timeline */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Progress Timeline</CardTitle>
              <CardDescription className="text-xs">Sequential audits checkpoints status tracker.</CardDescription>
            </CardHeader>
            <CardContent>
              <TaskTimeline task={task} />
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
