"use client"

import React from "react"
import { useDashboardStore } from "../../infrastructure/store/dashboard-store"
import { useNotificationStore } from "../../infrastructure/store/notification-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button } from "@smartflexi/shared-design-system"

interface ArrivalGuest {
  id: string
  name: string
  roomType: string
  arrival: string
  status: "pending" | "checked_in"
}

export default function ArrivalsWidget() {
  const { kpis, simulateWebSocketEvent } = useDashboardStore()
  const { addNotification } = useNotificationStore()

  // Mock arrivals pipeline
  const [arrivals, setArrivals] = React.useState<ArrivalGuest[]>([
    { id: "arr-1", name: "David Miller", roomType: "Deluxe Suite", arrival: "14:30", status: "pending" },
    { id: "arr-2", name: "Sarah Connor", roomType: "Executive Room", arrival: "16:00", status: "pending" },
    { id: "arr-3", name: "Robert Shaw", roomType: "Presidential Loft", arrival: "18:15", status: "pending" }
  ])

  const handleCheckIn = (id: string, name: string) => {
    setArrivals(prev => prev.map(a => a.id === id ? { ...a, status: "checked_in" } : a))
    
    // Simulate real-time checked in triggers
    simulateWebSocketEvent("guest.checked_in", { id, name })
    addNotification("Guest Arrived", `${name} checked in successfully.`, "booking")
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row justify-between items-center pb-2">
        <div>
          <CardTitle className="text-sm font-bold flex items-center gap-1.5">
            <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
            </svg>
            Upcoming Arrivals ({kpis.checkInsCount} expected)
          </CardTitle>
          <CardDescription className="text-xs">Guest arrivals queue for today</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {arrivals.filter(a => a.status === "pending").length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6 select-none">All arrivals processed successfully.</p>
          ) : (
            arrivals.filter(a => a.status === "pending").map((guest) => (
              <div
                key={guest.id}
                className="flex justify-between items-center p-2 rounded-lg border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">{guest.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{guest.roomType} | ETA: {guest.arrival}</div>
                </div>
                <Button
                  size="sm"
                  className="h-7 text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  onClick={() => handleCheckIn(guest.id, guest.name)}
                >
                  Check In
                </Button>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
