"use client"

import React, { useEffect } from "react"

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function DashboardError({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log the error to observability services
    console.error("[Dashboard Layout Error Boundary]:", error)
  }, [error])

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-slate-50 dark:bg-slate-900 min-h-[400px]">
      <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center text-red-600 dark:text-red-400 mb-4 shadow-sm">
        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>

      <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
        An Error Occurred in the Console
      </h2>
      
      <p className="text-xs sm:text-sm text-slate-400 dark:text-slate-500 mt-2 max-w-md">
        The dashboard layout was interrupted by an unexpected error:{" "}
        <code className="text-[11px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-mono text-red-600 dark:text-red-400 mt-1 block">
          {error.message || "Unknown error"}
        </code>
      </p>

      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={reset}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold shadow-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Retry View
        </button>
        <button
          onClick={() => window.location.href = "/en/dashboard"}
          className="px-4 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-md text-xs font-semibold transition-colors focus:outline-none"
        >
          Return Home
        </button>
      </div>
    </div>
  )
}
