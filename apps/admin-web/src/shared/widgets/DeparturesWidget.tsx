"use client"

import React from "react"
import { useDashboardStore } from "../../infrastructure/store/dashboard-store"
import { useNotificationStore } from "../../infrastructure/store/notification-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button } from "@smartflexi/shared-design-system"

interface DepartureGuest {
  id: string
  name: string
  roomNumber: string
  departure: string
  status: "pending" | "checked_out"
}

export default function DeparturesWidget() {
  const { kpis, simulateWebSocketEvent } = useDashboardStore()
  const { addNotification } = useNotificationStore()

  // Mock departures pipeline
  const [departures, setDepartures] = React.useState<DepartureGuest[]>([
    { id: "dep-1", name: "Alice Cooper", roomNumber: "201", departure: "10:30", status: "pending" },
    { id: "dep-2", name: "Bruce Wayne", roomNumber: "305", departure: "11:00", status: "pending" },
    { id: "dep-3", name: "Clark Kent", roomNumber: "402", departure: "12:15", status: "pending" }
  ])

  const handleCheckOut = (id: string, name: string, roomNumber: string) => {
    setDepartures(prev => prev.map(d => d.id === id ? { ...d, status: "checked_out" } : d))
    
    // Simulate real-time checkout triggers
    simulateWebSocketEvent("guest.checked_out", { id, name, roomNumber })
    addNotification("Guest Departed", `${name} checked out of Room ${roomNumber}.`, "booking")
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row justify-between items-center pb-2">
        <div>
          <CardTitle className="text-sm font-bold flex items-center gap-1.5">
            <svg className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Upcoming Departures ({kpis.checkOutsCount} expected)
          </CardTitle>
          <CardDescription className="text-xs">Guest departures queue for today</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {departures.filter(d => d.status === "pending").length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6 select-none">All check-outs completed successfully.</p>
          ) : (
            departures.filter(d => d.status === "pending").map((guest) => (
              <div
                key={guest.id}
                className="flex justify-between items-center p-2 rounded-lg border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">{guest.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Room {guest.roomNumber} | Checkout: {guest.departure}</div>
                </div>
                <Button
                  size="sm"
                  className="h-7 text-[10px] bg-amber-600 hover:bg-amber-700 text-white font-semibold"
                  onClick={() => handleCheckOut(guest.id, guest.name, guest.roomNumber)}
                >
                  Check Out
                </Button>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
