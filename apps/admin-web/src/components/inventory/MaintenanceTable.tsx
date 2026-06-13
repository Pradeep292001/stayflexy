import React, { useState } from "react"
import { useMaintenanceStore, MaintenanceTicket } from "@/infrastructure/store/maintenance-store"
import { useRoomStore } from "@/infrastructure/store/room-store"
import { Wrench, CheckCircle2, Trash2, ArrowUpDown } from "lucide-react"

export default function MaintenanceTable() {
  const { tickets, updateTicketStatus, assignStaff, deleteTicket } = useMaintenanceStore()
  const { updateRoomStatus } = useRoomStore()

  // States
  const [priorityFilter, setPriorityFilter] = useState("ALL")
  const [statusFilter, setStatusFilter] = useState("ALL")

  const filteredTickets = tickets.filter((t) => {
    const matchPriority = priorityFilter === "ALL" || t.priority === priorityFilter
    const matchStatus = statusFilter === "ALL" || t.status === statusFilter
    return matchPriority && matchStatus
  })

  const handleResolve = (ticket: MaintenanceTicket) => {
    updateTicketStatus(ticket.id, "resolved")
    updateRoomStatus(ticket.roomId, "dirty", "Maintenance resolved. Clear unit cleaning.")
  }

  return (
    <div className="space-y-4 text-left">
      {/* Filtering */}
      <div className="flex gap-3 justify-end">
        <select
          className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs focus:outline-none"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="ALL">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>

        <select
          className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs focus:outline-none"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      {/* Grid */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950 shadow-sm">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
              <th className="p-3">Ticket ID</th>
              <th className="p-3">Room</th>
              <th className="p-3">Title & Details</th>
              <th className="p-3">Priority</th>
              <th className="p-3">Status</th>
              <th className="p-3">Assigned Staff</th>
              <th className="p-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
            {filteredTickets.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-400 select-none">
                  No active maintenance tickets found.
                </td>
              </tr>
            ) : (
              filteredTickets.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40 text-slate-700 dark:text-slate-300 transition-colors">
                  <td className="p-3 font-mono font-bold">{t.id}</td>
                  <td className="p-3 font-bold">Room {t.roomNumber}</td>
                  <td className="p-3">
                    <div className="font-bold">{t.title}</div>
                    <div className="text-[10px] text-slate-400 leading-normal mt-0.5">{t.description}</div>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded ${
                      t.priority === "high" ? "bg-red-500/10 text-red-500" :
                      t.priority === "medium" ? "bg-amber-500/10 text-amber-500" : "bg-emerald-500/10 text-emerald-500"
                    }`}>
                      {t.priority}
                    </span>
                  </td>
                  <td className="p-3 uppercase font-extrabold text-[10px]">
                    <span className={
                      t.status === "resolved" ? "text-emerald-500" :
                      t.status === "in_progress" ? "text-purple-500" : "text-amber-500"
                    }>
                      {t.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="p-3 font-medium text-slate-500">{t.assignedStaff || "Unassigned"}</td>
                  <td className="p-3 flex justify-center gap-1.5 items-center">
                    {/* Assign Technician */}
                    {t.status === "pending" && (
                      <button
                        onClick={() => assignStaff(t.id, "Dave Grohl (AC Mech)")}
                        className="p-1 rounded bg-purple-50 text-purple-600 hover:bg-purple-100 dark:bg-purple-950/20 dark:text-purple-400"
                        title="Assign Dave"
                      >
                        <Wrench className="w-4 h-4" />
                      </button>
                    )}

                    {/* Resolve ticket */}
                    {t.status !== "resolved" && (
                      <button
                        onClick={() => handleResolve(t)}
                        className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400"
                        title="Resolve Ticket"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    )}

                    {/* Delete ticket */}
                    <button
                      onClick={() => {
                        if (confirm(`Delete ticket record ${t.id}?`)) {
                          deleteTicket(t.id)
                        }
                      }}
                      className="p-1 rounded bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400"
                      title="Remove Ticket"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
