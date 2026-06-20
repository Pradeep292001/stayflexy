import React from "react"
import { GuestStay } from "@/infrastructure/store/guest-store"
import { Calendar, CreditCard, ChevronRight } from "lucide-react"

interface GuestTimelineProps {
  stayHistory: GuestStay[]
}

export default function GuestTimeline({ stayHistory }: GuestTimelineProps) {
  if (!stayHistory || stayHistory.length === 0) {
    return (
      <div className="text-center py-6 text-slate-400 text-xs">
        No stay history records found.
      </div>
    )
  }

  return (
    <div className="relative border-l border-slate-200 dark:border-slate-800 ml-3 pl-4 space-y-5 text-left">
      {stayHistory.map((stay, idx) => (
        <div key={stay.id} className="relative">
          {/* Timeline Bullet */}
          <div className="absolute -left-[21.5px] top-1.5 w-3 h-3 rounded-full border border-blue-500 bg-white dark:bg-slate-950 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          </div>

          {/* Details */}
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-slate-400 font-bold">Booking Reference: {stay.id}</span>
              <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold border ${
                stay.status === "CHECKED_OUT" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/10" :
                stay.status === "CHECKED_IN" ? "bg-blue-500/10 text-blue-600 border-blue-500/10" :
                stay.status === "CANCELLED" ? "bg-red-500/10 text-red-600 border-red-500/10" :
                "bg-amber-500/10 text-amber-600 border-amber-500/10"
              }`}>
                {stay.status}
              </span>
            </div>

            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
              Room {stay.roomNumber}
            </h4>

            <div className="flex flex-col sm:flex-row justify-between text-[11px] text-slate-500 font-medium pt-1">
              <div className="flex items-center gap-1 text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
                <span>{stay.checkIn} to {stay.checkOut}</span>
              </div>
              <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-bold">
                <CreditCard className="w-3.5 h-3.5" />
                <span>Total amount paid: ${stay.amount}</span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
