"use client"

import React from "react"
import { useNotificationStore } from "../../infrastructure/store/notification-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button } from "@smartflexi/shared-design-system"

export default function NotificationsWidget() {
  const { notifications, markRead, markAllRead, clearAll } = useNotificationStore()

  const unreadList = notifications.filter(n => n.unread)

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row justify-between items-center pb-2">
        <div>
          <CardTitle className="text-sm font-bold flex items-center gap-1.5">
            <svg className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            Operations Alerts ({unreadList.length} unread)
          </CardTitle>
          <CardDescription className="text-xs">Live updates of system & properties events</CardDescription>
        </div>
        <div className="flex gap-2">
          {unreadList.length > 0 && (
            <button
              onClick={markAllRead}
              className="text-[10px] text-blue-500 hover:underline font-semibold focus:outline-none"
            >
              Read All
            </button>
          )}
          {notifications.length > 0 && (
            <button
              onClick={clearAll}
              className="text-[10px] text-red-500 hover:underline font-semibold focus:outline-none"
            >
              Clear
            </button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {notifications.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6 select-none font-medium">No active alerts.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => markRead(n.id)}
                className={`p-2 rounded-lg border border-slate-100 dark:border-slate-800/80 text-xs text-left cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-900/60 ${
                  n.unread ? "bg-indigo-50/10 dark:bg-indigo-950/10 font-medium" : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className={`font-semibold ${n.unread ? "text-slate-800 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"}`}>{n.title}</span>
                  <span className="text-[9px] text-slate-400 font-light">{n.timestamp}</span>
                </div>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-relaxed">{n.description}</p>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
