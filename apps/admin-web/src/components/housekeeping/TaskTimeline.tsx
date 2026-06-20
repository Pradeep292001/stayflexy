import React from "react"
import { HousekeepingTask } from "@/infrastructure/store/task-store"
import { useAssignmentStore } from "@/infrastructure/store/assignment-store"
import { CheckCircle2, Circle, Clock, Check } from "lucide-react"

interface TaskTimelineProps {
  task: HousekeepingTask
}

export default function TaskTimeline({ task }: TaskTimelineProps) {
  const { staff } = useAssignmentStore()
  const assigned = staff.find((s) => s.id === task.assignedStaffId)

  const steps = [
    {
      key: "pending",
      title: "Task Registered",
      description: `Task created at ${task.createdDate}`,
      isDone: true
    },
    {
      key: "assigned",
      title: "Staff Assigned",
      description: assigned ? `Assigned to ${assigned.name}` : "Awaiting assignment",
      isDone: ["assigned", "in_progress", "completed", "verified"].includes(task.status)
    },
    {
      key: "in_progress",
      title: "Cleaning Started",
      description: task.status === "in_progress" ? "Housekeeper currently working" : ["completed", "verified"].includes(task.status) ? "Completed work" : "Not started",
      isDone: ["in_progress", "completed", "verified"].includes(task.status)
    },
    {
      key: "completed",
      title: "Cleaned & Submitted",
      description: ["completed", "verified"].includes(task.status) ? "Cleaning finished, awaiting audit" : "Not clean yet",
      isDone: ["completed", "verified"].includes(task.status)
    },
    {
      key: "verified",
      title: "Supervisor Inspected",
      description: task.status === "verified" ? "Verified & marked ready" : "Inspection pending",
      isDone: task.status === "verified"
    }
  ]

  return (
    <div className="space-y-6 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100 dark:before:bg-slate-800 text-left">
      {steps.map((step, idx) => {
        const isCurrent = task.status === step.key || (task.status === "pending" && step.key === "pending")
        return (
          <div key={idx} className="flex gap-4 relative">
            {/* Step bullet */}
            <div
              className={`w-6.5 h-6.5 rounded-full flex items-center justify-center border-2 z-10 ${
                step.isDone
                  ? "bg-slate-900 border-slate-900 text-white dark:bg-slate-100 dark:border-slate-100 dark:text-slate-900"
                  : "bg-white border-slate-200 text-slate-300 dark:bg-slate-950 dark:border-slate-800"
              } ${isCurrent ? "ring-4 ring-blue-500/20" : ""}`}
            >
              {step.isDone ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Circle className="w-2.5 h-2.5 fill-current" />
              )}
            </div>

            {/* Step text */}
            <div className="space-y-0.5">
              <h4 className={`text-xs font-bold ${isCurrent ? "text-blue-600 dark:text-blue-400" : "text-slate-700 dark:text-slate-300"}`}>
                {step.title}
              </h4>
              <p className="text-[10px] text-slate-400">{step.description}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
