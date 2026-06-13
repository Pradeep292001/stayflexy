"use client"

import React from "react"

interface Activity {
  title: string
  timestamp: string
  desc: string
}

interface BookingTimelineProps {
  activityLog: Activity[]
}

export default function BookingTimeline({ activityLog }: BookingTimelineProps) {
  if (!activityLog || activityLog.length === 0) {
    return <p className="text-xs text-slate-400 text-center py-6">No activity logged.</p>
  }

  return (
    <div className="relative border-l border-slate-200 dark:border-slate-800 ml-3.5 pl-6 space-y-6">
      {activityLog.map((act, index) => (
        <div key={index} className="relative animate-in fade-in slide-in-from-left-1 duration-200">
          {/* Dot badge */}
          <div className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full border border-white dark:border-slate-950 bg-blue-500 shadow-sm" />
          
          <div className="text-left">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{act.title}</span>
            <span className="block text-[9px] text-slate-400 font-light mt-0.5">{act.timestamp}</span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {act.desc}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}
