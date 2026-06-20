"use client"

import React, { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useGuestStore, Guest, GuestStay } from "@/infrastructure/store/guest-store"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@smartflexi/shared-design-system"
import { Calendar, DollarSign, Clock, Search, Filter, User, ArrowRight, Activity, TrendingUp } from "lucide-react"

interface AggregatedStay extends GuestStay {
  guestId: string
  guestName: string
  guestEmail: string
}

export default function GuestHistoryPage() {
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"

  const { guests } = useGuestStore()

  // State filters
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc")

  // Compile all guest stays
  const allStays: AggregatedStay[] = guests.flatMap((guest) =>
    (guest.stayHistory || []).map((stay) => ({
      ...stay,
      guestId: guest.id,
      guestName: guest.name,
      guestEmail: guest.email
    }))
  )

  // Filter and sort stays
  const filteredStays = allStays
    .filter((stay) => {
      const matchSearch =
        stay.guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        stay.roomNumber.includes(searchTerm) ||
        stay.id.toLowerCase().includes(searchTerm.toLowerCase())
      
      const matchStatus = statusFilter === "ALL" || stay.status === statusFilter
      return matchSearch && matchStatus
    })
    .sort((a, b) => {
      const dateA = new Date(a.checkIn).getTime()
      const dateB = new Date(b.checkIn).getTime()
      return sortOrder === "desc" ? dateB - dateA : dateA - dateB
    })

  // Summary indicators
  const totalRevenue = allStays.reduce((acc, stay) => acc + stay.amount, 0)
  const staysCount = allStays.length
  const checkedInCount = allStays.filter(s => s.status === "CHECKED_IN").length
  const averageSpend = staysCount > 0 ? Math.round(totalRevenue / staysCount) : 0

  return (
    <PageContainer
      title="Guests Stays & History Ledger"
      description="Consolidated history log of hotel check-ins, check-outs, billing receipts, and stay timelines."
    >
      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Bookings Recorded</span>
              <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">{staysCount}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Calendar className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Check-ins</span>
              <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{checkedInCount}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Activity className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Stay Billings</span>
              <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">${totalRevenue.toLocaleString()}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-yellow-500/10 text-yellow-600 dark:text-yellow-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Average Spend/Stay</span>
              <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">${averageSpend}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main filter & table layout */}
      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between space-y-3 md:space-y-0 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <CardTitle className="text-sm font-bold text-left">Timeline Stays Directory</CardTitle>
            <CardDescription className="text-xs text-left">Search room check-in logs, inspect departure timings, and view payments.</CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative w-48 sm:w-60">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search guest or room..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
              />
            </div>

            {/* Status Filter Dropdown */}
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="CHECKED_IN">Checked In</option>
                <option value="CHECKED_OUT">Checked Out</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            {/* Sort Toggle */}
            <button
              onClick={() => setSortOrder(prev => prev === "desc" ? "asc" : "desc")}
              className="px-2.5 py-1.5 text-xs font-semibold rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
            >
              {sortOrder === "desc" ? "Newest First" : "Oldest First"}
            </button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-500 dark:text-slate-400">
              <thead className="text-[9px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/10 border-b border-slate-100 dark:border-slate-800/80">
                <tr>
                  <th className="py-3 px-4">Booking ID</th>
                  <th className="py-3 px-4">Guest Info</th>
                  <th className="py-3 px-4">Room No.</th>
                  <th className="py-3 px-4">Stay Interval</th>
                  <th className="py-3 px-4">Bill Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {filteredStays.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-400">
                      No stays registry logs found matching the current filters.
                    </td>
                  </tr>
                ) : (
                  filteredStays.map((stay) => {
                    return (
                      <tr key={`${stay.guestId}-${stay.id}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                        <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                          {stay.id}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col text-left">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">{stay.guestName}</span>
                            <span className="text-[10px] text-slate-400">{stay.guestEmail}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-[10px] text-slate-600 dark:text-slate-300">
                            Room {stay.roomNumber}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                            <span>{stay.checkIn}</span>
                            <ArrowRight className="w-3 h-3 text-slate-300" />
                            <span>{stay.checkOut}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-100">
                          ${stay.amount}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide ${
                              stay.status === "CHECKED_IN"
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : stay.status === "CHECKED_OUT"
                                ? "bg-slate-500/10 text-slate-600 dark:text-slate-400"
                                : stay.status === "CONFIRMED"
                                ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                                : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {stay.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => router.push(`/${locale}/guests/${stay.guestId}`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-[10px] font-bold text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-900 transition-colors focus:outline-none"
                          >
                            <User className="w-3 h-3" />
                            View Profile
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
