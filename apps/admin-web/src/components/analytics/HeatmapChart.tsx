import React from "react"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@smartflexi/shared-design-system"

export default function HeatmapChart() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
  
  const roomTypes = [
    { name: "Deluxe Suite", rates: [80, 85, 78, 88, 95, 98, 90] },
    { name: "Double Room", rates: [70, 72, 68, 75, 85, 92, 80] },
    { name: "Single Room", rates: [60, 65, 62, 70, 78, 85, 72] },
    { name: "Executive Suite", rates: [90, 92, 88, 94, 98, 100, 95] }
  ]

  // Color shading mapping based on occupancy rate
  const getCellColor = (rate: number) => {
    if (rate >= 95) return "bg-blue-600 text-white"
    if (rate >= 85) return "bg-blue-500/80 text-white"
    if (rate >= 75) return "bg-blue-400/60 text-slate-900 dark:text-slate-100"
    if (rate >= 65) return "bg-blue-300/40 text-slate-800 dark:text-slate-200"
    return "bg-blue-200/20 text-slate-500"
  }

  return (
    <div className="space-y-4 text-left">
      <div className="overflow-x-auto border rounded-xl bg-white dark:bg-slate-950 p-4">
        <div className="min-w-[550px] space-y-3">
          {/* Weekday headers */}
          <div className="grid grid-cols-8 gap-2 text-center text-[10px] font-extrabold uppercase text-slate-400">
            <div className="text-left font-bold pl-2">Room Type</div>
            {days.map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          {/* Grid rows */}
          <div className="space-y-2">
            {roomTypes.map((row) => (
              <div key={row.name} className="grid grid-cols-8 gap-2 items-center text-center text-xs">
                {/* Room type label */}
                <div className="text-left font-bold text-slate-700 dark:text-slate-300 truncate pl-2">
                  {row.name}
                </div>

                {/* Heatmap cells */}
                {row.rates.map((rate, idx) => (
                  <div
                    key={idx}
                    className={`py-2 rounded-lg font-bold flex flex-col justify-center items-center select-none transition-transform hover:scale-105 duration-200 ${getCellColor(
                      rate
                    )}`}
                    title={`${row.name} Occupancy on ${days[idx]}: ${rate}%`}
                  >
                    <span>{rate}%</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-[9px] font-bold uppercase text-slate-400 justify-start pl-2">
        <span className="text-slate-550">Occupancy Level:</span>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-blue-200/20" />
            <span>&lt; 65%</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-blue-300/40" />
            <span>65% - 75%</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-blue-400/60" />
            <span>75% - 85%</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-blue-500/80" />
            <span>85% - 95%</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-blue-600" />
            <span>95%+</span>
          </div>
        </div>
      </div>
    </div>
  )
}
