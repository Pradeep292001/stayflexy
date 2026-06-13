import React from "react"
import { useInventoryStore } from "@/infrastructure/store/inventory-store"
import { useAvailabilityStore } from "@/infrastructure/store/availability-store"
import { Edit3, Check } from "lucide-react"

export default function InventoryMatrix() {
  const { roomTypes, allotments, setAllotment } = useInventoryStore()
  const { currentDate } = useAvailabilityStore()

  // Generate 7 consecutive dates starting from currentDate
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
    return {
      availableCount: allot?.availableCount ?? (rt ? rt.totalRooms : 5),
      price: allot?.price ?? (rt ? rt.basePrice : 100)
    }
  }

  const handleUpdateCount = (date: string, roomTypeId: string, val: string) => {
    const parsed = parseInt(val)
    if (!isNaN(parsed) && parsed >= 0) {
      setAllotment(date, roomTypeId, { availableCount: parsed })
    }
  }

  const handleUpdatePrice = (date: string, roomTypeId: string, val: string) => {
    const parsed = parseFloat(val)
    if (!isNaN(parsed) && parsed >= 0) {
      setAllotment(date, roomTypeId, { price: parsed })
    }
  }

  return (
    <div className="space-y-4 text-left">
      <div className="flex justify-between items-center">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          7-Day Rates & Allotment Override Grid
        </h3>
        <span className="text-[10px] text-slate-400 font-bold bg-slate-100 dark:bg-slate-900 border px-2 py-0.5 rounded">
          Inline Sync Active
        </span>
      </div>

      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs text-left">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
                <th className="p-3 w-44">Room Category</th>
                {dates.map((date) => {
                  const day = new Date(date).toLocaleDateString("en-US", { weekday: "short" })
                  const dayNum = date.split("-")[2]
                  return (
                    <th key={date} className="p-3 text-center border-l border-slate-100 dark:border-slate-900 min-w-[100px]">
                      <div>{day}</div>
                      <div className="text-[10px] font-black text-slate-400">{dayNum}</div>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
              {roomTypes.map((rt) => (
                <tr key={rt.id} className="hover:bg-slate-50/20 dark:hover:bg-slate-900/10">
                  <td className="p-3 font-bold">
                    <div className="text-xs text-slate-800 dark:text-slate-200">{rt.name}</div>
                    <div className="text-[9px] text-slate-400 font-extrabold uppercase mt-0.5">{rt.code} • Base: ${rt.basePrice}</div>
                  </td>

                  {dates.map((date) => {
                    const data = getCellData(date, rt.id)
                    return (
                      <td key={date} className="p-2 text-center border-l border-slate-100 dark:border-slate-900 space-y-1.5">
                        {/* Allotment Count */}
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-[9px] text-slate-400 font-semibold uppercase">Count:</span>
                          <input
                            type="number"
                            min="0"
                            className="w-12 text-center font-bold px-1 py-0.5 border rounded bg-slate-50 dark:bg-slate-900 dark:border-slate-800 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-blue-500 text-[11px]"
                            value={data.availableCount}
                            onChange={(e) => handleUpdateCount(date, rt.id, e.target.value)}
                          />
                        </div>

                        {/* Price */}
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-[9px] text-slate-400 font-semibold uppercase">Rate:</span>
                          <div className="relative">
                            <span className="absolute left-1.5 top-0.5 text-[10px] text-slate-400 font-bold">$</span>
                            <input
                              type="number"
                              min="0"
                              className="w-14 pl-4 pr-1 py-0.5 text-center font-bold border rounded bg-slate-50 dark:bg-slate-900 dark:border-slate-800 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-blue-500 text-[11px]"
                              value={data.price}
                              onChange={(e) => handleUpdatePrice(date, rt.id, e.target.value)}
                            />
                          </div>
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
