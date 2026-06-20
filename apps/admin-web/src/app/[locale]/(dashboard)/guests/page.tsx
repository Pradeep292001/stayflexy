"use client"

import React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import GuestTable from "@/components/guests/GuestTable"
import { UserPlus, Award, Calendar, Users } from "lucide-react"

export default function GuestsRegistryPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  return (
    <PageContainer
      title="Guests CRM Registry"
      description="Manage customer profiles, stay records, comfort preferences, and loyalty program accounts."
      action={
        <div className="flex gap-2">
          {/* Loyalty page */}
          <Link
            href={`/${locale}/guests/loyalty`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <Award className="w-3.5 h-3.5" />
            Loyalty Club
          </Link>

          {/* Stay History */}
          <Link
            href={`/${locale}/guests/history`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <Calendar className="w-3.5 h-3.5" />
            Stays Ledger
          </Link>

          {/* Add Guest */}
          <Link
            href={`/${locale}/guests/create`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-sm transition-colors focus:outline-none"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Guest
          </Link>
        </div>
      }
    >
      <GuestTable />
    </PageContainer>
  )
}
