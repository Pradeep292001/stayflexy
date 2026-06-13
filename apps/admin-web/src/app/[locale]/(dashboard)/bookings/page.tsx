"use client"

import React from "react"
import Link from "next/link"
import PageContainer from "@/components/PageContainer"
import BookingTable from "@/components/bookings/BookingTable"
import { Calendar, Plus, UserPlus } from "lucide-react"
import { useParams } from "next/navigation"

export default function BookingsDeskPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  return (
    <PageContainer
      title="Bookings Desk"
      description="Manage guest reservations, view stay channels, allocate rooms, and check guests in or out."
      action={
        <div className="flex gap-2">
          {/* Calendar view */}
          <Link
            href={`/${locale}/bookings/calendar`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <Calendar className="w-3.5 h-3.5" />
            Calendar Grid
          </Link>

          {/* Walk-in Booking desk */}
          <Link
            href={`/${locale}/bookings/walk-in`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Walk-in Desk
          </Link>

          {/* Create Booking */}
          <Link
            href={`/${locale}/bookings/create`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-sm transition-colors focus:outline-none"
          >
            <Plus className="w-3.5 h-3.5" />
            New Booking
          </Link>
        </div>
      }
    >
      <BookingTable />
    </PageContainer>
  )
}
