"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import ReservationCard from "@/components/channels/ReservationCard"
import { useReservationStore, OTAReservation } from "@/infrastructure/store/reservation-store"
import { Search, Filter, AlertCircle } from "lucide-react"

export default function ReservationsMonitoringPage() {
  const { reservations } = useReservationStore()
  
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  // Filter reservations
  const filteredReservations = reservations.filter((res) => {
    const matchesSearch =
      res.guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      res.providerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      res.id.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = statusFilter === "all" || res.status === statusFilter

    return matchesSearch && matchesStatus
  })

  return (
    <PageContainer
      title="OTA Reservations"
      description="Monitor incoming bookings imported from connected channel APIs, track status validation logs, and resolve overbooking clashes."
    >
      <div className="space-y-6 text-left">
        {/* Search & Filters Row */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-808 shadow-sm">
          {/* Search */}
          <div className="relative w-full sm:max-w-xs">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search guest name, OTA ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-medium placeholder-slate-400"
            />
          </div>

          {/* Status filters */}
          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            <span className="text-[10px] uppercase font-bold text-slate-400 mr-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Filter status:
            </span>
            {["all", "imported", "failed", "duplicate"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 text-[10px] font-bold rounded-lg border transition-all uppercase tracking-wider ${
                  statusFilter === status
                    ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                    : "bg-white text-slate-650 hover:bg-slate-50 border-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-800 dark:hover:bg-slate-900"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Mapped Cards List */}
        {filteredReservations.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-950 border rounded-xl text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-350 dark:text-slate-655" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Reservations Found</h4>
            <p className="text-xs text-slate-400 max-w-xs">
              No reservation logs matched your filter constraints.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredReservations.map((res) => (
              <ReservationCard key={res.id} reservation={res} />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  )
}
