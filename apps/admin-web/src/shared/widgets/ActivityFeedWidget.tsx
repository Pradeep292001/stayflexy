"use client"

import React, { useState } from "react"
import { useDashboardStore } from "../../infrastructure/store/dashboard-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button } from "@smartflexi/shared-design-system"

export default function ActivityFeedWidget() {
  const { activityFeed } = useDashboardStore()
  const [pageSize, setPageSize] = useState(4)

  const visibleActivities = activityFeed.slice(0, pageSize)
  const hasMore = activityFeed.length > pageSize

  const handleLoadMore = () => {
    setPageSize(prev => prev + 4)
  }

  const getIcon = (type: string) => {
    switch (type) {
      case "booking.created":
        return "📅"
      case "booking.cancelled":
        return "❌"
      case "payment.completed":
        return "💵"
      case "guest.checked_in":
        return "🔑"
      case "guest.checked_out":
        return "🚪"
      case "room.cleaned":
        return "🧹"
      default:
        return "ℹ️"
    }
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-sm font-bold flex items-center gap-1.5">
          <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          Live Activity Feed
        </CardTitle>
        <CardDescription className="text-xs">Real-time property transactions audit trail</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
          {visibleActivities.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6 select-none">No recent activity.</p>
          ) : (
            visibleActivities.map((act) => (
              <div
                key={act.id}
                className="flex items-start gap-2.5 p-2 rounded-lg border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 text-xs animate-in slide-in-from-top-1 duration-200"
              >
                <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs flex-shrink-0 select-none shadow-sm">
                  {getIcon(act.type)}
                </div>
                <div className="flex-1 text-left min-w-0">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate pr-2">{act.title}</span>
                    <span className="text-[9px] text-slate-400 font-light flex-shrink-0">{act.timestamp}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-relaxed break-words">{act.description}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {hasMore && (
          <div className="flex justify-center border-t border-slate-100 dark:border-slate-800/60 pt-3">
            <Button size="sm" variant="outline" className="text-[10px] h-8 font-semibold" onClick={handleLoadMore}>
              Load More Activity
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
