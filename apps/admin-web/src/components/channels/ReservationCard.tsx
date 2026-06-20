"use client"

import React from "react"
import { OTAReservation, useReservationStore } from "@/infrastructure/store/reservation-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { Calendar, User, DollarSign, CheckCircle2, AlertTriangle, RefreshCw } from "lucide-react"

interface ReservationCardProps {
  reservation: OTAReservation
}

export default function ReservationCard({ reservation }: ReservationCardProps) {
  const { updateReservationStatus } = useReservationStore()

  const handleReimport = () => {
    // Reset status to imported
    updateReservationStatus(reservation.id, "imported")
    alert("Re-imported booking. Allocation synced with inventory database.")
  }

  const statusStyles: Record<OTAReservation["status"], string> = {
    imported: "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50",
    failed: "bg-rose-55/10 text-rose-600 border-rose-200 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/50",
    duplicate: "bg-amber-55/10 text-amber-600 border-amber-250 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/50"
  }

  return (
    <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 hover:shadow-md transition-shadow text-left">
      <CardContent className="p-5 space-y-4">
        {/* Header: OTA Source & Status */}
        <div className="flex justify-between items-start">
          <div className="space-y-0.5">
            <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">OTA Booking Origin</span>
            <h4 className="text-xs font-black text-slate-850 dark:text-slate-100">{reservation.providerName}</h4>
          </div>
          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase border tracking-wider ${statusStyles[reservation.status]}`}>
            {reservation.status}
          </span>
        </div>

        {/* Guest Name & Room Type */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-850 dark:text-slate-200">
            <User className="w-3.5 h-3.5 text-blue-500" />
            {reservation.guestName}
          </div>
          <p className="text-[10px] text-slate-500 pl-5">Mapped Room: {reservation.roomTypeName}</p>
        </div>

        {/* Stay details */}
        <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-450 border-t border-b border-slate-50 dark:border-slate-900 py-2">
          <div>
            <span className="block text-[8px] font-bold uppercase text-slate-400">Check In</span>
            <span className="flex items-center gap-1 font-mono font-medium">
              <Calendar className="w-3 h-3" />
              {reservation.checkInDate}
            </span>
          </div>
          <div>
            <span className="block text-[8px] font-bold uppercase text-slate-400">Check Out</span>
            <span className="flex items-center gap-1 font-mono font-medium">
              <Calendar className="w-3 h-3" />
              {reservation.checkOutDate}
            </span>
          </div>
        </div>

        {/* Error message if failed / duplicate */}
        {reservation.errorMessage && (
          <div className="p-2.5 rounded bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 flex items-start gap-2 text-[10px] text-rose-600 dark:text-rose-400 leading-normal">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <p>{reservation.errorMessage}</p>
          </div>
        )}

        {/* Total & Re-import button */}
        <div className="flex justify-between items-center pt-1">
          <div>
            <span className="block text-[8px] font-bold uppercase text-slate-400">Net Rate</span>
            <span className="text-sm font-black text-slate-900 dark:text-slate-100 font-mono">
              ${reservation.totalAmount.toLocaleString()}
            </span>
          </div>
          {reservation.status !== "imported" && (
            <button
              onClick={handleReimport}
              className="flex items-center gap-1 px-3 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 text-[9px] font-extrabold uppercase transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Re-import
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
