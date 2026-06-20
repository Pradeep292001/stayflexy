import React, { useState } from "react"
import { useAssignmentStore, HousekeepingStaff } from "@/infrastructure/store/assignment-store"
import { useTaskStore, HousekeepingTask } from "@/infrastructure/store/task-store"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@smartflexi/shared-design-system"
import { User, ClipboardList, Clock, ShieldAlert, UserCheck, RefreshCw, XCircle } from "lucide-react"

export default function AssignmentBoard() {
  const { staff, updateStaffStatus } = useAssignmentStore()
  const { tasks, assignTask } = useTaskStore()

  // Selected task for manual assignment
  const [selectedTaskId, setSelectedTaskId] = useState("")

  // Unassigned tasks
  const unassignedTasks = tasks.filter((t) => !t.assignedStaffId)

  // Workload calculations: count how many active cleaning tasks each staff member has
  const getWorkload = (staffId: string) => {
    return tasks.filter(
      (t) => t.assignedStaffId === staffId && ["assigned", "in_progress"].includes(t.status)
    ).length
  }

  // Handle task assignment
  const handleAssign = (taskId: string, staffId: string) => {
    assignTask(taskId, staffId)
    setSelectedTaskId("")

    // Dispatch local custom window event for websocket simulations
    const customEvent = new CustomEvent("ws-event-received", {
      detail: {
        type: "housekeeping.task.assigned",
        payload: { id: taskId, assignedStaffId: staffId }
      }
    })
    window.dispatchEvent(customEvent)
  }

  return (
    <div className="space-y-6 text-left">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Housekeeper workload list */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <UserCheck className="w-4.5 h-4.5 text-blue-600" />
            Housekeeping Team Directory & Workload
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {staff.map((member) => {
              const workload = getWorkload(member.id)
              const memberTasks = tasks.filter((t) => t.assignedStaffId === member.id)

              // Workload balance indicators
              const isOverloaded = workload >= 3
              const isUnderloaded = workload === 0 && member.status === "active"

              return (
                <Card key={member.id} className="h-fit">
                  <CardContent className="p-4 space-y-4">
                    {/* Header: Name & Role */}
                    <div className="flex justify-between items-start">
                      <div className="space-y-0.5">
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {member.name}
                        </h4>
                        <span className="block text-[9px] font-extrabold uppercase tracking-wider text-slate-400">
                          {member.role} ({member.shift} shift)
                        </span>
                      </div>
                      <select
                        value={member.status}
                        onChange={(e) => updateStaffStatus(member.id, e.target.value as any)}
                        className={`text-[9px] font-bold uppercase tracking-wider border rounded px-1.5 py-0.5 focus:outline-none ${
                          member.status === "active"
                            ? "bg-green-50/50 border-green-200 text-green-600 dark:bg-green-950/20 dark:border-green-900"
                            : member.status === "on_break"
                            ? "bg-amber-50/50 border-amber-200 text-amber-600 dark:bg-amber-950/20 dark:border-amber-900"
                            : "bg-slate-50 border-slate-200 text-slate-400 dark:bg-slate-900 dark:border-slate-800"
                        }`}
                      >
                        <option value="active">Active</option>
                        <option value="on_break">On Break</option>
                        <option value="off_duty">Off Duty</option>
                      </select>
                    </div>

                    {/* Workload Indicator */}
                    <div className="flex items-center justify-between text-[10px] py-1 px-2 rounded bg-slate-50 dark:bg-slate-900">
                      <span className="font-semibold text-slate-500">Active Load:</span>
                      <div className="flex items-center gap-1.5 font-bold">
                        <span className={isOverloaded ? "text-rose-500" : isUnderloaded ? "text-amber-500" : "text-emerald-500"}>
                          {workload} Cleaning Tasks
                        </span>
                        {isOverloaded && <ShieldAlert className="w-3.5 h-3.5 text-rose-500 animate-bounce" />}
                      </div>
                    </div>

                    {/* Member's Tasks List */}
                    <div className="space-y-2">
                      <span className="block text-[9px] font-bold uppercase text-slate-400">Assigned Tasks</span>
                      {memberTasks.length === 0 ? (
                        <p className="text-[10px] text-slate-400 italic">No tasks assigned.</p>
                      ) : (
                        <div className="space-y-1.5">
                          {memberTasks.map((t) => (
                            <div
                              key={t.id}
                              className="flex justify-between items-center p-2 rounded border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/10 text-[10px]"
                            >
                              <div className="text-left">
                                <span className="font-bold text-slate-700 dark:text-slate-200">Room {t.roomNumber}</span>
                                <p className="text-slate-400 text-[9px]">{t.title}</p>
                              </div>
                              <button
                                onClick={() => assignTask(t.id, null)}
                                className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                                title="Unassign task"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>

        {/* Unassigned Tasks queue / quick assignment tool */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <ClipboardList className="w-4.5 h-4.5 text-blue-600" />
            Unassigned Queue
          </h3>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs font-bold">Manual Assignment Tool</CardTitle>
              <CardDescription className="text-[10px]">Select any unassigned room cleaning task, then choose a team member.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {unassignedTasks.length === 0 ? (
                <p className="text-center py-6 text-xs text-slate-400">All cleaning tasks assigned!</p>
              ) : (
                <div className="space-y-3">
                  {/* Task list dropdown selection */}
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase">1. Choose Task</label>
                    <select
                      value={selectedTaskId}
                      onChange={(e) => setSelectedTaskId(e.target.value)}
                      className="w-full mt-1 px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    >
                      <option value="">-- Select Task --</option>
                      {unassignedTasks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.id} - Room {t.roomNumber} ({t.priority})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Housekeeper list selection */}
                  {selectedTaskId && (
                    <div className="space-y-2 animate-in slide-in-from-top-2 duration-200">
                      <label className="block text-[9px] font-bold text-slate-400 uppercase">2. Assign to Staff</label>
                      <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                        {staff
                          .filter((s) => s.status === "active")
                          .map((hk) => {
                            const load = getWorkload(hk.id)
                            return (
                              <button
                                key={hk.id}
                                onClick={() => handleAssign(selectedTaskId, hk.id)}
                                className="w-full flex justify-between items-center p-2 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-[10px]"
                              >
                                <span className="font-bold text-slate-700 dark:text-slate-300">{hk.name}</span>
                                <span className="text-[9px] font-semibold text-slate-400">Load: {load} active</span>
                              </button>
                            )
                          })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
