"use client"

import React from "react"

export default function DashboardLoading() {
  return (
    <div className="w-full flex-1 flex flex-col p-6 sm:p-8 animate-pulse">
      {/* Title skeleton */}
      <div className="flex justify-between items-center pb-6 mb-6 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-md" />
          <div className="h-4 w-64 bg-slate-200 dark:bg-slate-800 rounded-md" />
        </div>
        <div className="h-9 w-24 bg-slate-200 dark:bg-slate-800 rounded-md" />
      </div>

      {/* Grid skeletons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 border border-slate-200 dark:border-slate-800 rounded-xl p-6 bg-white dark:bg-slate-950/40">
            <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded-md mb-4" />
            <div className="h-8 w-16 bg-slate-200 dark:bg-slate-800 rounded-md" />
          </div>
        ))}
      </div>

      {/* Main skeleton body */}
      <div className="h-60 border border-slate-200 dark:border-slate-800 rounded-xl p-6 bg-white dark:bg-slate-950/40">
        <div className="h-5 w-40 bg-slate-200 dark:bg-slate-800 rounded-md mb-4" />
        <div className="space-y-3">
          <div className="h-3 w-full bg-slate-100 dark:bg-slate-900 rounded-md" />
          <div className="h-3 w-5/6 bg-slate-100 dark:bg-slate-900 rounded-md" />
          <div className="h-3 w-4/6 bg-slate-100 dark:bg-slate-900 rounded-md" />
        </div>
      </div>
    </div>
  )
}
