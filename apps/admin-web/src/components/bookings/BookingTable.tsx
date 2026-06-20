"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useBookingStore, Booking } from "../../infrastructure/store/booking-store"
import { useBookingFilterStore } from "../../infrastructure/store/booking-filter-store"
import StatusBadge from "./StatusBadge"
import { ArrowUpDown, ChevronLeft, ChevronRight, CheckCircle2, XCircle, ArrowRightLeft } from "lucide-react"

export default function BookingTable() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"
  const { bookings, checkInBooking, checkOutBooking, cancelBooking } = useBookingStore()
  const { filters, setSearch, setStatus, setSource, setPaymentStatus, setDateRange, setSorting } = useBookingFilterStore()
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(5)
  const [visibleColumns, setVisibleColumns] = useState({
    id: true,
    guest: true,
    room: true,
    dates: true,
    status: true,
    payment: true,
    total: true,
    actions: true
  })

  // Apply filters
  const filteredBookings = bookings.filter((b) => {
    const matchSearch =
      b.guestName.toLowerCase().includes(filters.search.toLowerCase()) ||
      b.id.toLowerCase().includes(filters.search.toLowerCase())
    
    const matchStatus = filters.status === "ALL" || b.status === filters.status
    const matchRoomType = filters.roomType === "ALL" || b.roomType === filters.roomType
    const matchPayment = filters.paymentStatus === "ALL" || b.paymentStatus === filters.paymentStatus
    const matchSource = filters.source === "ALL" || b.source === filters.source

    let matchDateRange = true
    if (filters.startDate) {
      matchDateRange = matchDateRange && b.checkIn >= filters.startDate
    }
    if (filters.endDate) {
      matchDateRange = matchDateRange && b.checkIn <= filters.endDate
    }

    return matchSearch && matchStatus && matchRoomType && matchPayment && matchSource && matchDateRange
  })

  // Apply sorting
  const sortedBookings = [...filteredBookings].sort((a, b) => {
    const key = filters.sortBy as keyof Booking
    let valA = a[key]
    let valB = b[key]

    if (typeof valA === "string") {
      valA = valA.toLowerCase()
      valB = (valB as string).toLowerCase()
    }

    if (valA < valB) return filters.sortOrder === "asc" ? -1 : 1
    if (valA > valB) return filters.sortOrder === "asc" ? 1 : -1
    return 0
  })

  // Pagination bounds
  const totalItems = sortedBookings.length
  const totalPages = Math.ceil(totalItems / pageSize) || 1
  const paginatedBookings = sortedBookings.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const handleSort = (column: string) => {
    const order = filters.sortBy === column && filters.sortOrder === "asc" ? "desc" : "asc"
    setSorting(column, order)
  }

  const handleExportCSV = () => {
    const headers = ["Ref ID,Guest Name,Email,Room Type,Room Number,Check-In,Check-Out,Status,Payment,Amount\n"]
    const rows = sortedBookings.map(
      (b) =>
        `${b.id},${b.guestName},${b.email},${b.roomType},${b.roomNumber},${b.checkIn},${b.checkOut},${b.status},${b.paymentStatus},${b.totalAmount}\n`
    )
    const blob = new Blob([...headers, ...rows], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.setAttribute("href", url)
    a.setAttribute("download", `Smartflexi-Reservations-${new Date().toISOString().slice(0,10)}.csv`)
    a.click()
  }

  return (
    <div className="space-y-4">
      {/* Search & Custom filters panel */}
      <div className="flex flex-col md:flex-row gap-3 justify-between items-start md:items-center">
        <div className="w-full md:max-w-xs">
          <input
            type="text"
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 placeholder-slate-400 focus:outline-none"
            placeholder="Search by Guest name or reference..."
            value={filters.search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2 items-center w-full md:w-auto justify-end">
          {/* Start Date */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase">From:</span>
            <input
              type="date"
              className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-1.5 py-0.5 text-[10px] focus:outline-none"
              value={filters.startDate}
              onChange={(e) => setDateRange(e.target.value, filters.endDate)}
            />
          </div>

          {/* End Date */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase">To:</span>
            <input
              type="date"
              className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-1.5 py-0.5 text-[10px] focus:outline-none"
              value={filters.endDate}
              onChange={(e) => setDateRange(filters.startDate, e.target.value)}
            />
          </div>

          {/* Source Selector */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:outline-none"
            value={filters.source}
            onChange={(e) => setSource(e.target.value)}
          >
            <option value="ALL">All Sources</option>
            <option value="DIRECT">Direct Website</option>
            <option value="OTA">OTA Channels</option>
            <option value="WALK_IN">Walk-In Desk</option>
            <option value="OTHER">Other Channels</option>
          </select>

          {/* Status selector */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:outline-none"
            value={filters.status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="CHECKED_OUT">Checked Out</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          {/* Payment status selector */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:outline-none"
            value={filters.paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
          >
            <option value="ALL">All Billings</option>
            <option value="PAID">Paid</option>
            <option value="PARTIAL">Partial</option>
            <option value="UNPAID">Unpaid</option>
          </select>

          {/* Exporter */}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* Grid visibility config */}
      <div className="flex justify-end gap-2 text-[10px] text-slate-400 font-semibold mb-2">
        <span className="mr-1">Columns:</span>
        {Object.keys(visibleColumns).map((col) => (
          <button
            key={col}
            onClick={() => setVisibleColumns(prev => ({ ...prev, [col]: !prev[col as keyof typeof visibleColumns] }))}
            className={`px-1.5 py-0.5 rounded border transition-colors uppercase ${
              visibleColumns[col as keyof typeof visibleColumns]
                ? "border-blue-200 dark:border-blue-900 text-blue-500 bg-blue-500/5"
                : "border-slate-200 dark:border-slate-800 text-slate-400"
            }`}
          >
            {col}
          </button>
        ))}
      </div>

      {/* Table Frame */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
                {visibleColumns.id && (
                  <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("id")}>
                    <div className="flex items-center gap-1">Ref ID <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.guest && (
                  <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("guestName")}>
                    <div className="flex items-center gap-1">Guest <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.room && (
                  <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("roomNumber")}>
                    <div className="flex items-center gap-1">Allocated <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.dates && (
                  <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("checkIn")}>
                    <div className="flex items-center gap-1">Dates <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.status && (
                  <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("status")}>
                    <div className="flex items-center gap-1">Status <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.payment && (
                  <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("paymentStatus")}>
                    <div className="flex items-center gap-1">Billing <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.total && (
                  <th className="p-3 cursor-pointer select-none text-right" onClick={() => handleSort("totalAmount")}>
                    <div className="flex items-center gap-1 justify-end">Total <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.actions && <th className="p-3 text-center">Operations</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
              {paginatedBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 select-none">
                    No matching reservations found.
                  </td>
                </tr>
              ) : (
                paginatedBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40 text-slate-700 dark:text-slate-300 transition-colors">
                    {visibleColumns.id && (
                      <td className="p-3 font-mono font-bold text-[10px]">
                        <Link href={`/${locale}/bookings/${b.id}`} className="text-blue-600 hover:underline">
                          {b.id}
                        </Link>
                      </td>
                    )}
                    {visibleColumns.guest && <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{b.guestName}</td>}
                    {visibleColumns.room && <td className="p-3 font-medium">Room {b.roomNumber} ({b.roomType})</td>}
                    {visibleColumns.dates && <td className="p-3 font-medium">{b.checkIn} to {b.checkOut}</td>}
                    {visibleColumns.status && (
                      <td className="p-3">
                        <StatusBadge status={b.status} />
                      </td>
                    )}
                    {visibleColumns.payment && (
                      <td className="p-3">
                        <StatusBadge status={b.paymentStatus} />
                      </td>
                    )}
                    {visibleColumns.total && <td className="p-3 font-extrabold text-right text-slate-800 dark:text-slate-200">${b.totalAmount}</td>}
                    {visibleColumns.actions && (
                      <td className="p-3 flex justify-center gap-1.5 items-center">
                        {b.status === "CONFIRMED" && (
                          <button
                            onClick={() => checkInBooking(b.id, b.roomNumber)}
                            className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400"
                            title="Check In"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                        {b.status === "CHECKED_IN" && (
                          <button
                            onClick={() => checkOutBooking(b.id)}
                            className="p-1 rounded bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-950/20 dark:text-amber-400"
                            title="Check Out"
                          >
                            <ArrowRightLeft className="w-4 h-4" />
                          </button>
                        )}
                        {b.status !== "CANCELLED" && b.status !== "CHECKED_OUT" && (
                          <button
                            onClick={() => cancelBooking(b.id)}
                            className="p-1 rounded bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400"
                            title="Cancel Booking"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div className="flex justify-between items-center px-4 py-3 bg-slate-50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-900">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">
            Showing {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, totalItems)} of {totalItems} Bookings
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 disabled:opacity-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 disabled:opacity-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
