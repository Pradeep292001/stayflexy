"use client"

import React, { useState, useEffect } from "react"
import { create } from "zustand"
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, dummyThemeStore } from "@stayflexi/shared-design-system"

// App-specific UI state
interface AppState {
  currentOrg: string
  currentHotel: string
  setOrg: (org: string) => void
  setHotel: (hotel: string) => void
}

const useAppState = create<AppState>((set) => ({
  currentOrg: "Stayflexi Corporate Group",
  currentHotel: "Stayflexi Grand Bangalore",
  setOrg: (org) => set({ currentOrg: org }),
  setHotel: (hotel) => set({ currentHotel: hotel }),
}))

export default function AdminDashboard() {
  const { currentOrg, currentHotel, setOrg, setHotel } = useAppState()
  const { theme, toggleTheme } = dummyThemeStore()
  const [realtimeOccupancy, setRealtimeOccupancy] = useState(74)
  const [messages, setMessages] = useState<string[]>([
    "System Initialized",
    "Real-time update stream established over Websocket"
  ])

  useEffect(() => {
    // Mock websocket update events
    const interval = setInterval(() => {
      const delta = Math.floor(Math.random() * 5) - 2
      setRealtimeOccupancy((prev) => Math.max(10, Math.min(100, prev + delta)))
      setMessages((prev) => [
        `[${new Date().toLocaleTimeString()}] Occupancy updated to ${realtimeOccupancy + delta}%`,
        ...prev.slice(0, 4)
      ])
    }, 8000)
    return () => clearInterval(interval)
  }, [realtimeOccupancy])

  return (
    <div className={`min-h-screen p-8 ${theme === "dark" ? "dark bg-slate-900 text-white" : "bg-slate-50 text-slate-900"}`}>
      {/* Top Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 mb-8 border-b border-slate-200 dark:border-slate-800 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Stayflexi PMS Admin</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Active: <strong>{currentOrg}</strong> | Hotel: <strong>{currentHotel}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Org Selector */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm"
            value={currentOrg}
            onChange={(e) => setOrg(e.target.value)}
          >
            <option value="Stayflexi Corporate Group">Stayflexi Corporate Group</option>
            <option value="Devulapalli Resorts Ltd">Devulapalli Resorts Ltd</option>
            <option value="Stayflexy Airport Inn">Stayflexy Airport Inn</option>
          </select>

          {/* Hotel Selector */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm"
            value={currentHotel}
            onChange={(e) => setHotel(e.target.value)}
          >
            <option value="Stayflexi Grand Bangalore">Stayflexi Grand Bangalore</option>
            <option value="Stayflexi Hyderabad Premium">Stayflexi Hyderabad Premium</option>
            <option value="Stayflexi Tirupati Suite">Stayflexi Tirupati Suite</option>
          </select>

          {/* Theme Toggle */}
          <Button variant="outline" size="sm" onClick={toggleTheme}>
            Toggle Theme ({theme})
          </Button>
        </div>
      </header>

      {/* Main Grid */}
      <main className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Real-time Occupancy</CardTitle>
            <CardDescription>Streaming metrics via WebSocket</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-blue-600 dark:text-blue-400">
              {realtimeOccupancy}%
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full mt-4 overflow-hidden">
              <div
                className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${realtimeOccupancy}%` }}
              ></div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active Reservations</CardTitle>
            <CardDescription>Daily bookings counts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-emerald-600 dark:text-emerald-400">
              184
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-4">
              +12 new check-ins arriving today
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dynamic Rate Strategy</CardTitle>
            <CardDescription>Managed by Pricing Engine (Port 3011)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-amber-600 dark:text-amber-400">
              $145 <span className="text-xs text-slate-500">/ night avg</span>
            </div>
            <div className="mt-4 flex gap-2">
              <span className="inline-block bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 text-xs px-2.5 py-0.5 rounded-full font-semibold">
                Surge Active (1.2x)
              </span>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Websocket Notification Log */}
      <section className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle>Real-Time Activity Log</CardTitle>
            <CardDescription>Live messages received from WebSocket backend connections</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 font-mono text-xs text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/50 p-4 rounded-lg border">
              {messages.map((msg, index) => (
                <li key={index} className="flex gap-2">
                  <span className="text-blue-500">✓</span> {msg}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
