"use client"

import React from "react"
import Link from "next/link"
import { Booking } from "../../infrastructure/store/booking-store"
import StatusBadge from "./StatusBadge"
import { Calendar, User } from "lucide-react"

interface BookingCardProps {
  booking: Booking
}

export default function BookingCard({ booking }: BookingCardProps) {
  return (
    <div className="flex flex-col p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm transition-all hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700">
      {/* Header */}
      <div className="flex justify-between items-start mb-3">
        <div>
          <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 uppercase tracking-wider font-bold">
            Ref: {booking.id}
          </span>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mt-0.5">
            <User className="w-4 h-4 text-slate-400" />
            {booking.guestName}
          </h3>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      {/* Details list */}
      <div className="flex-1 space-y-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-50 dark:border-slate-900">
        <div className="flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>
            {booking.checkIn} to {booking.checkOut}
          </span>
        </div>
        <div className="flex items-center justify-between text-[11px] font-medium bg-slate-50 dark:bg-slate-900/60 p-2 rounded-md">
          <span>Room {booking.roomNumber} ({booking.roomType})</span>
          <span className="font-extrabold text-slate-800 dark:text-slate-200">${booking.totalAmount}</span>
        </div>
      </div>

      {/* Footer trigger link */}
      <div className="flex gap-2.5 pt-4 mt-3 border-t border-slate-100 dark:border-slate-800/80">
        <Link
          href={`/en/bookings/${booking.id}`}
          className="w-1/2 text-center py-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-[10px] font-bold rounded-lg text-slate-600 dark:text-slate-300 transition-colors focus:outline-none"
        >
          View Details
        </Link>
        <Link
          href={`/en/bookings/edit/${booking.id}`}
          className="w-1/2 text-center py-2 bg-blue-600 hover:bg-blue-700 text-[10px] font-bold rounded-lg text-white transition-colors focus:outline-none"
        >
          Edit Booking
        </Link>
      </div>
    </div>
  )
}
