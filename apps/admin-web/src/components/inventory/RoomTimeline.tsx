import React from "react"
import { RoomHistoryEntry } from "@/infrastructure/store/room-store"

interface RoomTimelineProps {
  history: RoomHistoryEntry[]
}

export default function RoomTimeline({ history }: RoomTimelineProps) {
  if (!history || history.length === 0) {
    return (
      <div className="text-center py-6 text-slate-400 text-xs">
        No operational records available.
      </div>
    )
  }

  return (
    <div className="relative border-l border-slate-200 dark:border-slate-800 ml-3 pl-4 space-y-5 text-left">
      {history.map((entry, idx) => (
        <div key={idx} className="relative">
          {/* Bullet dot */}
          <div className="absolute -left-[21.5px] top-1.5 w-3 h-3 rounded-full border border-blue-500 bg-white dark:bg-slate-950 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          </div>
          
          {/* Audit contents */}
          <div className="space-y-1">
            <span className="block text-[10px] text-slate-400 font-bold">{entry.timestamp}</span>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">{entry.title}</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{entry.desc}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
