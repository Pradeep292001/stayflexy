import React from "react"
import { HousekeepingTask, useTaskStore } from "@/infrastructure/store/task-store"
import { useAssignmentStore } from "@/infrastructure/store/assignment-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { CheckCircle2, ClipboardList, Clock, User, ArrowRight } from "lucide-react"
import PriorityBadge from "./PriorityBadge"
import StatusBadge from "./StatusBadge"

interface TaskCardProps {
  task: HousekeepingTask
  onSelect?: (id: string) => void
}

export default function TaskCard({ task, onSelect }: TaskCardProps) {
  const { staff } = useAssignmentStore()
  const { updateTaskStatus } = useTaskStore()

  const assignedStaff = staff.find((s) => s.id === task.assignedStaffId)

  // Status transitions
  const handleNextStatus = (e: React.MouseEvent) => {
    e.stopPropagation()
    const transitions: Record<HousekeepingTask["status"], HousekeepingTask["status"]> = {
      pending: "assigned",
      assigned: "in_progress",
      in_progress: "completed",
      completed: "verified",
      verified: "verified"
    }
    updateTaskStatus(task.id, transitions[task.status])

    // Dispatch local custom window event for websocket simulations
    const customEvent = new CustomEvent("ws-event-received", {
      detail: {
        type: "housekeeping.task.status.updated",
        payload: { id: task.id, status: transitions[task.status] }
      }
    })
    window.dispatchEvent(customEvent)
  }

  const statusColors: Record<HousekeepingTask["status"], string> = {
    pending: "text-slate-500 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800",
    assigned: "text-blue-600 bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900/50",
    in_progress: "text-amber-600 bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50",
    completed: "text-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50",
    verified: "text-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-900/50"
  }

  const statusLabels: Record<HousekeepingTask["status"], string> = {
    pending: "Pending",
    assigned: "Assigned",
    in_progress: "In Progress",
    completed: "Completed",
    verified: "Verified & Ready"
  }

  return (
    <Card
      onClick={() => onSelect?.(task.id)}
      className="cursor-pointer hover:shadow-md transition-shadow text-left border bg-white dark:bg-slate-950"
    >
      <CardContent className="p-4 space-y-3">
        {/* Header: Room & Priority */}
        <div className="flex justify-between items-center">
          <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
            Room {task.roomNumber}
          </span>
          <div className="flex items-center gap-1.5">
            <PriorityBadge priority={task.priority} />
            <StatusBadge status={task.status} />
          </div>
        </div>

        {/* Title & Description */}
        <div className="space-y-0.5">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">{task.title}</h4>
          <p className="text-[10px] text-slate-400 line-clamp-2">{task.description}</p>
        </div>

        {/* Footer info: Staff & Due Date */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-50 dark:border-slate-900 text-[10px] text-slate-400">
          <div className="flex items-center gap-1">
            <User className="w-3.5 h-3.5" />
            <span>{assignedStaff ? assignedStaff.name : "Unassigned"}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>{task.dueDate.split(" ")[1] || task.dueDate}</span>
          </div>
        </div>

        {/* Action Button */}
        {task.status !== "verified" && (
          <button
            onClick={handleNextStatus}
            className="w-full flex items-center justify-center gap-1 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 text-[10px] font-bold uppercase transition-colors"
          >
            {task.status === "pending" && "Mark Assigned"}
            {task.status === "assigned" && "Start Work"}
            {task.status === "in_progress" && "Complete Work"}
            {task.status === "completed" && "Approve / Verify"}
            <ArrowRight className="w-3 h-3 ml-1" />
          </button>
        )}
      </CardContent>
    </Card>
  )
}
