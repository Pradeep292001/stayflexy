"use client"

import React, { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useRoomStore, Room } from "@/infrastructure/store/room-store"
import { useInventoryStore } from "@/infrastructure/store/inventory-store"
import { useNotificationStore } from "@/infrastructure/store/notification-store"
import { Card, CardContent, Button } from "@smartflexi/shared-design-system"

export default function CreateRoomPage() {
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"

  const { addRoom } = useRoomStore()
  const { roomTypes } = useInventoryStore()
  const { addNotification } = useNotificationStore()

  const [number, setNumber] = useState("")
  const [roomTypeId, setRoomTypeId] = useState(roomTypes[0]?.id || "")
  const [notes, setNotes] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!number || !roomTypeId) return

    const newId = `R-${Math.floor(1000 + Math.random() * 9000)}`
    const newRoom: Room = {
      id: newId,
      number,
      roomTypeId,
      status: "available",
      housekeeperId: null,
      notes,
      blockedReason: null,
      blockedUntil: null,
      history: [
        {
          timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
          title: "Room Added",
          desc: "Physical unit registered in the property inventory."
        }
      ]
    }

    addRoom(newRoom)
    addNotification("Room Registered", `Unit ${number} added to registry`, "room")
    router.push(`/${locale}/inventory/rooms`)
  }

  return (
    <PageContainer
      title="Add Physical Room Unit"
      description="Register a new room number layout to the property database allocations."
    >
      <div className="max-w-md mx-auto w-full text-left">
        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
              {/* Room Number */}
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Room Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 106, 204B"
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                />
              </div>

              {/* Room Type select */}
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Room Category</label>
                <select
                  required
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                  value={roomTypeId}
                  onChange={(e) => setRoomTypeId(e.target.value)}
                >
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>{rt.name}</option>
                  ))}
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Operational Notes</label>
                <textarea
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none min-h-[60px]"
                  placeholder="e.g. Standard single with desk layout, quiet corner unit..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Footer action */}
              <div className="flex gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <Button
                  type="button"
                  variant="outline"
                  className="w-1/2 text-xs"
                  onClick={() => router.push(`/${locale}/inventory/rooms`)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="w-1/2 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  Register Unit
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
