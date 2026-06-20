"use client"

import React, { useState } from "react"
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@smartflexi/shared-design-system"

export default function HousekeepingPortal() {
  const [tasks, setTasks] = useState([
    { id: 1, roomNumber: "101", status: "Dirty", assignedTo: "Jane Doe", priority: "High" },
    { id: 2, roomNumber: "102", status: "Cleaned", assignedTo: "John Smith", priority: "Medium" },
    { id: 3, roomNumber: "103", status: "In Progress", assignedTo: "Sarah Jenkins", priority: "High" },
    { id: 4, roomNumber: "104", status: "Dirty", assignedTo: "Jane Doe", priority: "Low" },
  ])

  const toggleTaskStatus = (id: number) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const nextStatus = t.status === "Dirty" ? "In Progress" : t.status === "In Progress" ? "Cleaned" : "Dirty"
          return { ...t, status: nextStatus }
        }
        return t
      })
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8 text-slate-900">
      <header className="pb-6 mb-8 border-b flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-emerald-700">Housekeeping Console</h1>
          <p className="text-sm text-slate-500 mt-1">Live Room Inspection, Cleaning Queue, and Maintenance Log</p>
        </div>
      </header>

      <main className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Daily Cleaning Tasks</CardTitle>
            <CardDescription>Update task statuses to sync updates to the front desk in real-time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {tasks.map((task) => (
                <div key={task.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-white rounded-lg border shadow-sm gap-4">
                  <div>
                    <h3 className="font-bold text-lg">Room {task.roomNumber}</h3>
                    <p className="text-sm text-slate-500">
                      Staff: {task.assignedTo} | Priority:{" "}
                      <span className={task.priority === "High" ? "text-red-500 font-bold" : "text-slate-500"}>
                        {task.priority}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                        task.status === "Cleaned"
                          ? "bg-green-100 text-green-800"
                          : task.status === "In Progress"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {task.status}
                    </span>
                    <Button variant="outline" size="sm" onClick={() => toggleTaskStatus(task.id)}>
                      Toggle Status
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
