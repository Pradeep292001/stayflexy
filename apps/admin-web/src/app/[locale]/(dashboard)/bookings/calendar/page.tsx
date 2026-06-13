"use client"

import React from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import BookingCalendar from "@/components/bookings/BookingCalendar"
import { List, UserPlus } from "lucide-react"

export default function CalendarPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  return (
    <PageContainer
      title="Booking Schedule Calendar"
      description="Visual timeline schedules. Shift active blocks to modify check-in and check-out dates."
      action={
        <div className="flex gap-2">
          {/* List desk */}
          <button
            onClick={() => router.push(`/${locale}/bookings`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <List className="w-3.5 h-3.5" />
            Bookings List
          </button>
          
          {/* Walk-in desk */}
          <button
            onClick={() => router.push(`/${locale}/bookings/walk-in`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Walk-in Desk
          </button>
        </div>
      }
    >
      <BookingCalendar />
    </PageContainer>
  )
}
