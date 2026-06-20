"use client"

import React, { useState } from "react"
import { useDashboardStore } from "../../infrastructure/store/dashboard-store"
import { useNotificationStore } from "../../infrastructure/store/notification-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button } from "@smartflexi/shared-design-system"

type ActionType = "booking" | "checkin" | "checkout" | "block" | "maintenance" | null

export default function QuickActionsWidget() {
  const [activeAction, setActiveAction] = useState<ActionType>(null)
  const { simulateWebSocketEvent } = useDashboardStore()
  const { addNotification } = useNotificationStore()

  // Form states
  const [guestName, setGuestName] = useState("")
  const [roomNumber, setRoomNumber] = useState("")
  const [amount, setAmount] = useState("")

  const handleClose = () => {
    setActiveAction(null)
    setGuestName("")
    setRoomNumber("")
    setAmount("")
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (activeAction === "booking") {
      const bid = `B-${Math.floor(1000 + Math.random() * 9000)}`
      const val = parseFloat(amount) || 120
      simulateWebSocketEvent("booking.created", { id: bid, name: guestName })
      simulateWebSocketEvent("payment.completed", { amount: val })
      addNotification("New Reservation", `Booking ${bid} created for ${guestName}`, "booking")
    } 
    else if (activeAction === "checkin") {
      const bid = `B-${Math.floor(1000 + Math.random() * 9000)}`
      simulateWebSocketEvent("guest.checked_in", { id: bid, name: guestName, roomNumber })
      addNotification("Check-In Complete", `${guestName} checked in to Room ${roomNumber}`, "room")
    } 
    else if (activeAction === "checkout") {
      simulateWebSocketEvent("guest.checked_out", { id: `B-8832`, roomNumber })
      addNotification("Check-Out Processed", `Checked out Room ${roomNumber}`, "room")
    } 
    else if (activeAction === "block") {
      simulateWebSocketEvent("room.status.updated", { roomNumber, status: "BLOCKED" })
      addNotification("Room Blocked", `Room ${roomNumber} blocked for maintenance`, "room")
    } 
    else if (activeAction === "maintenance") {
      simulateWebSocketEvent("room.status.updated", { roomNumber, status: "MAINTENANCE" })
      addNotification("Maintenance Task", `Service task logged for Room ${roomNumber}`, "system")
    }

    handleClose()
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-sm font-bold flex items-center gap-1.5">
          <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Quick Actions Desk
        </CardTitle>
        <CardDescription className="text-xs">Front-desk operational actions</CardDescription>
      </CardHeader>
      <CardContent>
        {activeAction === null ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setActiveAction("booking")}
              className="flex flex-col items-center justify-center p-3 rounded-lg border border-slate-100 dark:border-slate-900 bg-slate-50 dark:bg-slate-900 text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="text-sm mb-1">📅</span> Create Booking
            </button>
            <button
              onClick={() => setActiveAction("checkin")}
              className="flex flex-col items-center justify-center p-3 rounded-lg border border-slate-100 dark:border-slate-900 bg-slate-50 dark:bg-slate-900 text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="text-sm mb-1">🔑</span> Check-In Guest
            </button>
            <button
              onClick={() => setActiveAction("checkout")}
              className="flex flex-col items-center justify-center p-3 rounded-lg border border-slate-100 dark:border-slate-900 bg-slate-50 dark:bg-slate-900 text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="text-sm mb-1">🚪</span> Check-Out Guest
            </button>
            <button
              onClick={() => setActiveAction("block")}
              className="flex flex-col items-center justify-center p-3 rounded-lg border border-slate-100 dark:border-slate-900 bg-slate-50 dark:bg-slate-900 text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="text-sm mb-1">🚫</span> Block Room
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 p-1 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center pb-1.5 border-b border-slate-100 dark:border-slate-800/80">
              <span className="text-xs font-bold capitalize text-slate-800 dark:text-slate-200">
                {activeAction === "booking" && "New Booking"}
                {activeAction === "checkin" && "Check-In"}
                {activeAction === "checkout" && "Check-Out"}
                {activeAction === "block" && "Block Room"}
              </span>
              <button type="button" onClick={handleClose} className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">✕</button>
            </div>

            {(activeAction === "booking" || activeAction === "checkin") && (
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Guest Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jane Doe"
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                />
              </div>
            )}

            {(activeAction === "checkin" || activeAction === "checkout" || activeAction === "block") && (
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Room Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 104"
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                />
              </div>
            )}

            {activeAction === "booking" && (
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Daily rate ($)</label>
                <input
                  type="number"
                  placeholder="e.g. 120"
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <Button type="button" size="sm" variant="outline" className="w-1/2 text-[10px]" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="w-1/2 text-[10px] bg-blue-600 text-white hover:bg-blue-700">
                Submit
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
