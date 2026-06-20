"use client"

import React, { useState, useEffect } from "react"

export interface NotificationItem {
  id: string
  title: string
  description: string
  timestamp: string
  unread: boolean
}

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "n-1",
      title: "System Initialized",
      description: "PMS console connection is established.",
      timestamp: "Just now",
      unread: true
    },
    {
      id: "n-2",
      title: "Welcome to Smartflexi",
      description: "Multi-tenant environment dashboard loaded.",
      timestamp: "5 mins ago",
      unread: true
    }
  ])

  // Hook into custom events to populate notifications in real-time
  useEffect(() => {
    const handleNewEvent = (e: CustomEvent) => {
      const { type, payload } = e.detail
      
      let title = "Real-time Event"
      let description = JSON.stringify(payload)
      
      switch(type) {
        case "booking.created":
          title = "New Booking Created"
          description = `Booking ${payload.id || ""} for guest ${payload.name || ""}`
          break
        case "booking.checked_in":
          title = "Guest Checked In"
          description = `Guest in Booking ${payload.id || ""} has checked in.`
          break
        case "room.cleaned":
          title = "Room Status Updated"
          description = `Room ${payload.roomNumber || ""} was marked CLEAN.`
          break
        case "occupancy.updated":
          title = "Occupancy Updated"
          description = `Occupancy rate changed to ${payload.occupancy || ""}%`
          break
        default:
          title = type
      }

      const newNotification: NotificationItem = {
        id: Math.random().toString(),
        title,
        description,
        timestamp: "Just now",
        unread: true
      }
      setNotifications(prev => [newNotification, ...prev.slice(0, 9)])
    }

    window.addEventListener("ws-event-received" as any, handleNewEvent as any)
    return () => {
      window.removeEventListener("ws-event-received" as any, handleNewEvent as any)
    }
  }, [])

  const unreadCount = notifications.filter(n => n.unread).length

  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })))
  }

  const handleClearAll = () => {
    setNotifications([])
    setIsOpen(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label={`View ${unreadCount} notifications`}
        className="relative p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <svg className="w-5.5 h-5.5 text-slate-600 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-1.5 shadow-lg z-40">
            <div className="flex justify-between items-center px-3 py-2 border-b border-slate-100 dark:border-slate-900">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Notifications</span>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[10px] text-blue-500 hover:underline font-semibold"
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-64 overflow-y-auto py-1">
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6 select-none">No notifications</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`px-3 py-2 rounded-md transition-colors ${
                      n.unread ? "bg-blue-50/20 dark:bg-blue-900/5" : ""
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <span className={`text-xs font-semibold ${n.unread ? "text-slate-800 dark:text-slate-200" : "text-slate-500 dark:text-slate-400"}`}>
                        {n.title}
                      </span>
                      <span className="text-[9px] text-slate-400 font-light">{n.timestamp}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 text-left mt-0.5 leading-relaxed">
                      {n.description}
                    </p>
                  </div>
                ))
              )}
            </div>

            {notifications.length > 0 && (
              <div className="flex justify-center border-t border-slate-100 dark:border-slate-900 pt-1.5 mt-1">
                <button
                  onClick={handleClearAll}
                  className="text-[10px] text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors font-medium"
                >
                  Clear All
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
