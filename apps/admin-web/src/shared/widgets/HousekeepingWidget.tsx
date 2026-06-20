"use client"

import React, { useState } from "react"
import { useDashboardStore } from "../../infrastructure/store/dashboard-store"
import { useNotificationStore } from "../../infrastructure/store/notification-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button } from "@smartflexi/shared-design-system"

interface HousekeepingTask {
  roomNumber: string
  roomType: string
  taskType: "Checkout Clean" | "Stayover Clean" | "Deep Clean"
  assignedStaff: string
  status: "dirty" | "clean"
}

export default function HousekeepingWidget() {
  const { kpis, simulateWebSocketEvent } = useDashboardStore()
  const { addNotification } = useNotificationStore()

  const [tasks, setTasks] = useState<HousekeepingTask[]>([
    { roomNumber: "101", roomType: "Deluxe Suite", taskType: "Checkout Clean", assignedStaff: "John Doe", status: "dirty" },
    { roomNumber: "105", roomType: "Executive Room", taskType: "Stayover Clean", assignedStaff: "Mary Jane", status: "dirty" },
    { roomNumber: "203", roomType: "Double Room", taskType: "Deep Clean", assignedStaff: "Sarah Cole", status: "dirty" }
  ])

  const handleMarkClean = (roomNumber: string) => {
    // Update local state
    setTasks(prev => prev.map(t => t.roomNumber === roomNumber ? { ...t, status: "clean" } : t))
    
    // Simulate real-time event updates
    simulateWebSocketEvent("room.cleaned", { roomNumber })
    addNotification("Room Cleaned", `Room ${roomNumber} is ready for check-in.`, "room")
  }

  const dirtyTasks = tasks.filter(t => t.status === "dirty")

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row justify-between items-center pb-2">
        <div>
          <CardTitle className="text-sm font-bold flex items-center gap-1.5">
            <svg className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 12a2 2 0 002-2V9a2 2 0 00-2-2h-3m-6 3h.01M9 16h.01M9 12h.01" />
            </svg>
            Housekeeping Queue ({kpis.cleaningRooms} pending)
          </CardTitle>
          <CardDescription className="text-xs">Active cleaning operations checklist</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {dirtyTasks.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6 select-none font-medium text-emerald-500">
              ✓ All rooms cleaned and inspected.
            </p>
          ) : (
            dirtyTasks.map((task) => (
              <div
                key={task.roomNumber}
                className="flex justify-between items-center p-2 rounded-lg border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 text-xs animate-in slide-in-from-top-1 duration-200"
              >
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">Room {task.roomNumber} ({task.roomType})</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{task.taskType} | Staff: {task.assignedStaff}</div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-[10px] border-emerald-500 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 font-bold"
                  onClick={() => handleMarkClean(task.roomNumber)}
                >
                  Mark Clean
                </Button>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
