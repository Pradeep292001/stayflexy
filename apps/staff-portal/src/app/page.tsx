"use client"

import React, { useState } from "react"
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@smartflexi/shared-design-system"

export default function StaffPortal() {
  const [rooms, setRooms] = useState([
    { number: "101", type: "Deluxe Suite", status: "Available", price: 120 },
    { number: "102", type: "Executive King", status: "Occupied", price: 180 },
    { number: "103", type: "Standard Double", status: "Dirty / Pending Clean", price: 90 },
    { number: "104", type: "Deluxe Suite", status: "Available", price: 125 },
  ])

  const toggleRoomStatus = (number: string) => {
    setRooms((prev) =>
      prev.map((r) => {
        if (r.number === number) {
          const nextStatus = r.status === "Available" ? "Occupied" : "Available"
          return { ...r, status: nextStatus }
        }
        return r
      })
    )
  }

  return (
    <div className="min-h-screen bg-slate-100 p-8 text-slate-900">
      <header className="pb-6 mb-8 border-b flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-violet-700">Staff Portal</h1>
          <p className="text-sm text-slate-500 mt-1">Front Desk Terminal & Reservation Check-in Control</p>
        </div>
      </header>

      <main className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="col-span-1 md:col-span-2">
          <CardHeader>
            <CardTitle>Room Inventory & Live Control</CardTitle>
            <CardDescription>Click check-in / check-out to toggle live room state changes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-xs text-slate-700 uppercase">
                  <tr>
                    <th className="px-6 py-3">Room</th>
                    <th className="px-6 py-3">Type</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Base Price</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((room) => (
                    <tr key={room.number} className="border-b bg-white hover:bg-slate-50">
                      <td className="px-6 py-4 font-bold">{room.number}</td>
                      <td className="px-6 py-4">{room.type}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${
                            room.status === "Available"
                              ? "bg-green-100 text-green-800"
                              : room.status === "Occupied"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {room.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">${room.price}/night</td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          variant={room.status === "Available" ? "default" : "outline"}
                          size="sm"
                          onClick={() => toggleRoomStatus(room.number)}
                        >
                          {room.status === "Available" ? "Check In" : "Check Out"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
