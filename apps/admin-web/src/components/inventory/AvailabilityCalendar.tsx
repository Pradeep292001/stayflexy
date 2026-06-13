import React from "react"
import { useInventoryStore } from "@/infrastructure/store/inventory-store"
import { useAvailabilityStore } from "@/infrastructure/store/availability-store"
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react"

export default function AvailabilityCalendar() {
  const { roomTypes, allotments } = useInventoryStore()
  const { currentDate, selectedRoomTypeId, setSelectedRoomTypeId, navigatePrev, navigateNext, navigateToday } = useAvailabilityStore()

  // Generate 7 consecutive dates
  const dates: string[] = []
  const start = new Date(currentDate)
  for (let i = 0; i < 7; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    dates.push(d.toISOString().split("T")[0])
  }

  const getCellData = (date: string, roomTypeId: string) => {
    const allot = allotments.find((a) => a.date === date && a.roomTypeId === roomTypeId)
    const rt = roomTypes.find((r) => r.id === roomTypeId)
    const total = rt ? rt.totalRooms : 10
    const available = allot?.availableCount ?? total
    const occupied = Math.max(0, total - available)
    const occupancyRate = Math.round((occupied / total) * 100)
    
    return {
      total,
      available,
      occupied,
      occupancyRate
    }
  }

  const filteredRoomTypes = selectedRoomTypeId === "ALL" 
    ? roomTypes 
    : roomTypes.filter(rt => rt.id === selectedRoomTypeId)

  return (
    <div className="space-y-4 text-left">
      {/* Navigation and Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center bg-slate-50 dark:bg-slate-900/30 p-3 rounded-xl border">
        <div className="flex items-center gap-2">
          <button
            onClick={navigatePrev}
            className="p-1.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:bg-slate-50 text-slate-500"
            title="Previous Week"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={navigateToday}
            className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:bg-slate-50 text-slate-600 dark:text-slate-400"
          >
            Today
          </button>
          <button
            onClick={navigateNext}
            className="p-1.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:bg-slate-50 text-slate-500"
            title="Next Week"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1 ml-2">
            <Calendar className="w-4 h-4 text-blue-500" />
            Week Starting: {currentDate}
          </span>
        </div>

        {/* Room Type Selector */}
        <select
          className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs focus:outline-none"
          value={selectedRoomTypeId}
          onChange={(e) => setSelectedRoomTypeId(e.target.value)}
        >
          <option value="ALL">All Categories</option>
          {roomTypes.map((rt) => (
            <option key={rt.id} value={rt.id}>{rt.name}</option>
          ))}
        </select>
      </div>

      {/* Grid */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs text-left">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
                <th className="p-3 w-48">Room Category</th>
                {dates.map((date) => {
                  const day = new Date(date).toLocaleDateString("en-US", { weekday: "short" })
                  const dayNum = date.split("-")[2]
                  return (
                    <th key={date} className="p-3 text-center border-l border-slate-100 dark:border-slate-900 min-w-[120px]">
                      <div>{day}</div>
                      <div className="text-[10px] text-slate-400 font-extrabold">{dayNum}</div>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
              {filteredRoomTypes.map((rt) => (
                <tr key={rt.id} className="hover:bg-slate-50/20 dark:hover:bg-slate-900/10">
                  <td className="p-3 font-bold">
                    <div className="text-xs text-slate-800 dark:text-slate-200">{rt.name}</div>
                    <div className="text-[9px] text-slate-400 font-extrabold uppercase mt-0.5">{rt.code} • Total: {rt.totalRooms} Rooms</div>
                  </td>

                  {dates.map((date) => {
                    const stats = getCellData(date, rt.id)
                    
                    // Occupancy rate color styling
                    const occColor = 
                      stats.occupancyRate > 80 ? "text-red-500 bg-red-500/10 border-red-500/15" :
                      stats.occupancyRate > 40 ? "text-amber-500 bg-amber-500/10 border-amber-500/15" :
                      "text-emerald-500 bg-emerald-500/10 border-emerald-500/15"

                    return (
                      <td key={date} className="p-3 text-center border-l border-slate-100 dark:border-slate-900 space-y-2">
                        {/* Occupancy Indicator badge */}
                        <div className="flex justify-center">
                          <span className={`px-2 py-0.5 rounded border text-[9px] font-extrabold ${occColor}`}>
                            {stats.occupancyRate}% OCC
                          </span>
                        </div>

                        {/* Counts info */}
                        <div className="text-[10px] space-y-0.5 font-medium text-slate-400">
                          <div className="flex justify-between px-1">
                            <span>Avail:</span>
                            <span className="font-extrabold text-slate-700 dark:text-slate-300">{stats.available}</span>
                          </div>
                          <div className="flex justify-between px-1">
                            <span>Occupied:</span>
                            <span className="font-extrabold text-slate-700 dark:text-slate-300">{stats.occupied}</span>
                          </div>
                        </div>

                        {/* Mini progress bar */}
                        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              stats.occupancyRate > 80 ? "bg-red-500" :
                              stats.occupancyRate > 40 ? "bg-amber-500" : "bg-emerald-500"
                            }`}
                            style={{ width: `${stats.occupancyRate}%` }}
                          />
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
