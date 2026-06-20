import React, { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { HousekeepingTask, useTaskStore } from "@/infrastructure/store/task-store"
import { useAssignmentStore } from "@/infrastructure/store/assignment-store"
import PriorityBadge from "./PriorityBadge"
import StatusBadge from "./StatusBadge"
import { Search, Filter, ArrowUpDown, ChevronRight, Check } from "lucide-react"

export default function TaskTable() {
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"

  const { tasks, updateTaskStatus } = useTaskStore()
  const { staff } = useAssignmentStore()

  // Local filters
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("ALL")
  const [priorityFilter, setPriorityFilter] = useState("ALL")

  const filteredTasks = tasks.filter((t) => {
    const assignedStaff = staff.find((s) => s.id === t.assignedStaffId)
    const staffName = assignedStaff ? assignedStaff.name.toLowerCase() : "unassigned"

    const matchesSearch =
      t.roomNumber.includes(searchTerm) ||
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      staffName.includes(searchTerm.toLowerCase())

    const matchesStatus = statusFilter === "ALL" || t.status === statusFilter
    const matchesPriority = priorityFilter === "ALL" || t.priority === priorityFilter

    return matchesSearch && matchesStatus && matchesPriority
  })

  const handleNextStatus = (id: string, currentStatus: HousekeepingTask["status"]) => {
    const transitions: Record<HousekeepingTask["status"], HousekeepingTask["status"]> = {
      pending: "assigned",
      assigned: "in_progress",
      in_progress: "completed",
      completed: "verified",
      verified: "verified"
    }
    updateTaskStatus(id, transitions[currentStatus])
  }

  const statusColors: Record<HousekeepingTask["status"], string> = {
    pending: "text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400",
    assigned: "text-blue-600 bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400",
    in_progress: "text-amber-600 bg-amber-100 dark:bg-amber-900/20 dark:text-amber-400",
    completed: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400",
    verified: "text-indigo-600 bg-indigo-100 dark:bg-indigo-900/20 dark:text-indigo-400"
  }

  return (
    <div className="space-y-4 text-left">
      {/* Search & Filters Row */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-48 sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search room, task or staff..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="assigned">Assigned</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="verified">Verified</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
        >
          <option value="ALL">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {/* Table grid */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <table className="w-full text-left text-xs text-slate-500 dark:text-slate-400">
          <thead className="text-[9px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/10 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-2.5 px-4">Task ID</th>
              <th className="py-2.5 px-4">Room No.</th>
              <th className="py-2.5 px-4">Task Action</th>
              <th className="py-2.5 px-4">Assigned Housekeeper</th>
              <th className="py-2.5 px-4">Priority</th>
              <th className="py-2.5 px-4">Status</th>
              <th className="py-2.5 px-4">Due Date</th>
              <th className="py-2.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
            {filteredTasks.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-10 text-slate-400">
                  No housekeeping tasks found matching current filters.
                </td>
              </tr>
            ) : (
              filteredTasks.map((t) => {
                const assigned = staff.find((s) => s.id === t.assignedStaffId)
                return (
                  <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                      {t.id}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-700 dark:text-slate-300">Room {t.roomNumber}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col text-left">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{t.title}</span>
                        <span className="text-[10px] text-slate-400 max-w-[180px] truncate">{t.description}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-300">
                      {assigned ? assigned.name : "Unassigned"}
                    </td>
                    <td className="py-3 px-4">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-mono text-[10px]">
                      {t.dueDate}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => router.push(`/${locale}/housekeeping/tasks/${t.id}`)}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-800 text-[10px] hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
                        >
                          Details
                        </button>
                        {t.status !== "verified" ? (
                          <button
                            onClick={() => handleNextStatus(t.id, t.status)}
                            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-[10px] font-bold hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors"
                          >
                            Advance
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="p-1 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
