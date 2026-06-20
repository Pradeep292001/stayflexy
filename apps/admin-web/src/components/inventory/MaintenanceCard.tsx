import React from "react"
import { MaintenanceTicket, useMaintenanceStore } from "@/infrastructure/store/maintenance-store"
import { useRoomStore } from "@/infrastructure/store/room-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { AlertCircle, CheckCircle, Wrench, UserCheck } from "lucide-react"

interface MaintenanceCardProps {
  ticket: MaintenanceTicket
}

export default function MaintenanceCard({ ticket }: MaintenanceCardProps) {
  const { updateTicketStatus, assignStaff } = useMaintenanceStore()
  const { updateRoomStatus } = useRoomStore()

  const priorityColors = {
    low: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/10",
    medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/10",
    high: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/10"
  }

  const handleResolve = () => {
    // Resolve ticket and free room status back to available (or dirty)
    updateTicketStatus(ticket.id, "resolved")
    updateRoomStatus(ticket.roomId, "dirty", "AC resolved. Housekeeping check required.")
  }

  return (
    <Card>
      <CardContent className="p-4 text-left space-y-3">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
              Ticket {ticket.id} • Room {ticket.roomNumber}
            </span>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{ticket.title}</h4>
          </div>
          <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded border ${priorityColors[ticket.priority]}`}>
            {ticket.priority}
          </span>
        </div>

        {/* Desc */}
        <p className="text-[11px] text-slate-500 leading-relaxed">{ticket.description}</p>

        {/* Meta / Staff */}
        <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[10px]">
          <span className="text-slate-400 font-semibold flex items-center gap-1">
            <UserCheck className="w-3.5 h-3.5 text-blue-500" />
            {ticket.assignedStaff || "Unassigned"}
          </span>

          <span className={`font-bold uppercase ${
            ticket.status === "resolved" ? "text-emerald-500" :
            ticket.status === "in_progress" ? "text-purple-500" : "text-amber-500"
          }`}>
            {ticket.status.replace("_", " ")}
          </span>
        </div>

        {/* Buttons */}
        {ticket.status !== "resolved" && (
          <div className="flex gap-2 pt-2">
            {!ticket.assignedStaff && (
              <button
                onClick={() => assignStaff(ticket.id, "Dave Grohl (AC Mech)")}
                className="w-1/2 flex items-center justify-center gap-1 py-1 text-[10px] font-bold uppercase tracking-wider rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-400"
              >
                <Wrench className="w-3 h-3" />
                Assign Dave
              </button>
            )}

            <button
              onClick={handleResolve}
              className={`flex items-center justify-center gap-1 py-1 text-[10px] font-bold uppercase tracking-wider rounded text-white ${
                ticket.assignedStaff ? "w-full bg-emerald-600 hover:bg-emerald-700" : "w-1/2 bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              <CheckCircle className="w-3 h-3" />
              Mark Resolved
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
