"use client"

import React from "react"
import { useCalendarStore } from "../../infrastructure/store/calendar-store"
import { useBookingStore } from "../../infrastructure/store/booking-store"
import StatusBadge from "./StatusBadge"
import { ChevronLeft, ChevronRight, Calendar, ArrowLeft, ArrowRight } from "lucide-react"

export default function BookingCalendar() {
  const { currentDate, viewMode, selectedRoomType, setViewMode, setSelectedRoomType, navigateToday, navigatePrev, navigateNext } = useCalendarStore()
  const { bookings, updateBooking } = useBookingStore()

  // Generate date headers list based on active view mode
  const getDatesRange = () => {
    const dates: Date[] = []
    const start = new Date(currentDate)
    
    // Shift start depending on view mode
    if (viewMode === "day") {
      dates.push(new Date(start))
    } else if (viewMode === "week") {
      // Show 7 days starting from currentDate
      for (let i = 0; i < 7; i++) {
        const d = new Date(start)
        d.setDate(start.getDate() + i)
        dates.push(d)
      }
    } else {
      // Show 14 days starting from currentDate
      for (let i = 0; i < 14; i++) {
        const d = new Date(start)
        d.setDate(start.getDate() + i)
        dates.push(d)
      }
    }
    return dates
  }

  const dateRange = getDatesRange()

  // Gather distinct rooms to display on Y-axis
  const roomRows = [
    { number: "101", type: "Deluxe Suite" },
    { number: "102", type: "Deluxe Suite" },
    { number: "201", type: "Executive Room" },
    { number: "204", type: "Executive Room" },
    { number: "305", type: "Presidential Loft" },
    { number: "402", type: "Double Room" },
    { number: "405", type: "Double Room" }
  ].filter(r => selectedRoomType === "ALL" || r.type === selectedRoomType)

  // Shift booking start date by a offset delta in days to simulate drag-and-drop
  const shiftBookingDays = (bookingId: string, daysOffset: number) => {
    const booking = bookings.find(b => b.id === bookingId)
    if (!booking) return

    const start = new Date(booking.checkIn)
    const end = new Date(booking.checkOut)
    
    start.setDate(start.getDate() + daysOffset)
    end.setDate(end.getDate() + daysOffset)

    updateBooking(bookingId, {
      checkIn: start.toISOString().split("T")[0],
      checkOut: end.toISOString().split("T")[0]
    })
  }

  return (
    <div className="space-y-4 text-xs">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-2">
          {/* Navigator */}
          <button onClick={navigatePrev} className="p-1.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900">
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button onClick={navigateToday} className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 font-semibold text-[10px] uppercase">
            Today
          </button>
          <button onClick={navigateNext} className="p-1.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900">
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          
          <span className="font-bold text-slate-700 dark:text-slate-200 ml-1.5 flex items-center gap-1">
            <Calendar className="w-4 h-4 text-slate-400" />
            {currentDate}
          </span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {/* Room Type filter */}
          <select
            className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 focus:outline-none"
            value={selectedRoomType}
            onChange={(e) => setSelectedRoomType(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            <option value="Deluxe Suite">Deluxe Suite</option>
            <option value="Executive Room">Executive Room</option>
            <option value="Presidential Loft">Presidential Loft</option>
            <option value="Double Room">Double Room</option>
          </select>

          {/* View mode selection */}
          <div className="flex rounded border overflow-hidden">
            {(["day", "week", "month"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1 font-semibold capitalize focus:outline-none ${
                  viewMode === mode
                    ? "bg-blue-600 text-white"
                    : "bg-white dark:bg-slate-950 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid Gantt Chart Schedule */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950 shadow-sm">
        <div className="overflow-x-auto">
          <div className="min-w-[800px]">
            {/* Table Header containing Dates */}
            <div className="flex bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-500 dark:text-slate-400">
              <div className="w-40 p-3 border-r border-slate-200 dark:border-slate-800 text-left">Room / Category</div>
              <div className="flex-1 flex">
                {dateRange.map((d) => (
                  <div key={d.toISOString()} className="flex-1 p-3 text-center border-r border-slate-200 dark:border-slate-800/80 last:border-r-0">
                    <span className="block text-[10px]">{d.toLocaleDateString("en-US", { weekday: "short" })}</span>
                    <span className="block text-sm font-extrabold text-slate-700 dark:text-slate-300 mt-0.5">{d.getDate()}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Room Rows Grid */}
            <div className="divide-y divide-slate-100 dark:divide-slate-900">
              {roomRows.map((room) => (
                <div key={room.number} className="flex min-h-[64px]">
                  {/* Y-Axis Room Card */}
                  <div className="w-40 p-3 border-r border-slate-200 dark:border-slate-800 text-left flex flex-col justify-center">
                    <span className="font-extrabold text-slate-800 dark:text-slate-200">Room {room.number}</span>
                    <span className="text-[9px] text-slate-400 mt-0.5 font-medium">{room.type}</span>
                  </div>

                  {/* X-Axis Date Blocks */}
                  <div className="flex-1 flex relative">
                    {/* Render matching reservations as overlay blocks span across days */}
                    {bookings
                      .filter((b) => b.roomNumber === room.number && b.status !== "CANCELLED")
                      .map((booking) => {
                        const checkInDate = new Date(booking.checkIn)
                        const checkOutDate = new Date(booking.checkOut)
                        
                        const firstDate = dateRange[0]
                        const lastDate = dateRange[dateRange.length - 1]

                        // Skip rendering if booking lies completely outside the visible dates range
                        if (checkOutDate < firstDate || checkInDate > lastDate) return null

                        // Calculate visual left position and width span
                        const visibleCheckIn = checkInDate < firstDate ? firstDate : checkInDate
                        const visibleCheckOut = checkOutDate > lastDate ? lastDate : checkOutDate

                        const startIndex = dateRange.findIndex(d => d.toDateString() === visibleCheckIn.toDateString())
                        const endIndex = dateRange.findIndex(d => d.toDateString() === visibleCheckOut.toDateString())

                        const leftPercent = (startIndex / dateRange.length) * 100
                        const widthPercent = ((endIndex - startIndex + 1) / dateRange.length) * 100

                        return (
                          <div
                            key={booking.id}
                            style={{
                              left: `${leftPercent}%`,
                              width: `${widthPercent}%`
                            }}
                            className="absolute top-2 bottom-2 rounded-lg bg-blue-100 border border-blue-300 dark:bg-blue-950/60 dark:border-blue-900/80 p-1.5 flex flex-col justify-between overflow-hidden shadow-sm z-10"
                          >
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-blue-900 dark:text-blue-200 truncate">{booking.guestName}</span>
                              <StatusBadge status={booking.status} />
                            </div>
                            
                            {/* Drag Simulation Controls */}
                            <div className="flex items-center justify-between text-[8px] text-blue-500 font-bold border-t border-blue-200 dark:border-blue-900/60 pt-1 mt-1">
                              <button onClick={() => shiftBookingDays(booking.id, -1)} className="hover:text-blue-700 dark:hover:text-blue-300">
                                <ArrowLeft className="w-2.5 h-2.5" />
                              </button>
                              <span>Shift Reservation</span>
                              <button onClick={() => shiftBookingDays(booking.id, 1)} className="hover:text-blue-700 dark:hover:text-blue-300">
                                <ArrowRight className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </div>
                        )
                      })}

                    {/* Background Grid Cells */}
                    {dateRange.map((d) => (
                      <div key={d.toISOString()} className="flex-1 border-r border-slate-100 dark:border-slate-900/60 last:border-r-0" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
