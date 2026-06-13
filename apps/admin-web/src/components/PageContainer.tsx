"use client"

import React, { Suspense } from "react"

interface PageContainerProps {
  title: string
  description?: string
  children: React.ReactNode
  action?: React.ReactNode
}

function PageLoadingFallback() {
  return (
    <div className="w-full min-h-[300px] flex flex-col items-center justify-center gap-3">
      <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      <p className="text-xs text-slate-400 font-medium">Loading operations console...</p>
    </div>
  )
}

export default function PageContainer({ title, description, children, action }: PageContainerProps) {
  return (
    <main className="w-full flex-1 flex flex-col min-w-0 p-4 sm:p-6 lg:p-8 animate-in fade-in duration-300">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-slate-800/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
            {title}
          </h1>
          {description && (
            <p className="text-xs sm:text-sm text-slate-400 dark:text-slate-500 mt-1 font-medium">
              {description}
            </p>
          )}
        </div>
        {action && <div className="flex-shrink-0">{action}</div>}
      </div>

      {/* Content */}
      <Suspense fallback={<PageLoadingFallback />}>
        {children}
      </Suspense>
    </main>
  )
}
