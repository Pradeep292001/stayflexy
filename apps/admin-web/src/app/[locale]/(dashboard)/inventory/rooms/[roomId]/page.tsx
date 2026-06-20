"use client"

import React, { use, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import RoomStatusBadge from "@/components/inventory/RoomStatusBadge"
import RoomTimeline from "@/components/inventory/RoomTimeline"
import BlockRoomModal from "@/components/inventory/BlockRoomModal"
import { useRoomStore, RoomStatus } from "@/infrastructure/store/room-store"
import { useInventoryStore } from "@/infrastructure/store/inventory-store"
import { useMaintenanceStore, MaintenanceTicket } from "@/infrastructure/store/maintenance-store"
import { Card, CardContent, CardHeader, CardTitle, Button } from "@smartflexi/shared-design-system"
import { Bed, Hammer, Ban, ShieldCheck, ChevronLeft, Wrench, AlertTriangle, CheckCircle2 } from "lucide-react"

interface RoomDetailsPageProps {
  params: Promise<{ roomId: string }>
}

export default function RoomDetailsPage({ params }: RoomDetailsPageProps) {
  const { roomId } = use(params)
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"

  const { rooms, updateRoomStatus, assignHousekeeper, blockRoom, unblockRoom } = useRoomStore()
  const { roomTypes } = useInventoryStore()
  const { tickets, createTicket } = useMaintenanceStore()

  const room = rooms.find((r) => r.id === roomId)

  // Modal control
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false)
  
  // Maintenance form inputs
  const [mntTitle, setMntTitle] = useState("")
  const [mntDesc, setMntDesc] = useState("")
  const [mntPriority, setMntPriority] = useState<"low" | "medium" | "high">("medium")

  if (!room) {
    return (
      <PageContainer title="Room Profile" description="Inspect operational logs.">
        <div className="text-center py-12 text-slate-400">
          <p>Room ID {roomId} not found in system databases.</p>
          <button onClick={() => router.push(`/${locale}/inventory/rooms`)} className="mt-4 text-xs text-blue-500 hover:underline">
            Return to Rooms Registry
          </button>
        </div>
      </PageContainer>
    )
  }

  const roomType = roomTypes.find((t) => t.id === room.roomTypeId)

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault()
    if (!mntTitle || !mntDesc) return

    const newTicketId = `MNT-${Math.floor(1000 + Math.random() * 9000)}`
    const newTicket: MaintenanceTicket = {
      id: newTicketId,
      roomId: room.id,
      roomNumber: room.number,
      title: mntTitle,
      description: mntDesc,
      priority: mntPriority,
      status: "pending",
      assignedStaff: null,
      createdDate: new Date().toISOString().slice(0, 16).replace("T", " "),
      resolvedDate: null
    }

    createTicket(newTicket)
    updateRoomStatus(room.id, "maintenance", `Maintenance Logged: ${mntTitle}`)
    
    // Clear inputs
    setMntTitle("")
    setMntDesc("")
    
    // Custom WS simulation
    const customEvent = new CustomEvent("ws-event-received", {
      detail: { type: "room.status.updated", payload: { id: room.id, status: "maintenance", notes: mntTitle } }
    })
    window.dispatchEvent(customEvent)
  }

  const handleBlockConfirm = (reason: string, untilDate: string) => {
    blockRoom(room.id, reason, untilDate)
    
    // Custom WS simulation
    const customEvent = new CustomEvent("ws-event-received", {
      detail: { type: "room.status.updated", payload: { id: room.id, status: "blocked", notes: `Blocked: ${reason}` } }
    })
    window.dispatchEvent(customEvent)
  }

  return (
    <PageContainer
      title={`Room Profile: Unit ${room.number}`}
      description="Inspect clean timelines, assign housekeeper tasks, log repairs tickets, or block listings."
      action={
        <button
          onClick={() => router.push(`/${locale}/inventory/rooms`)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Back to registry
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Main Unit overview */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card profile */}
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <Bed className="w-4 h-4 text-blue-500" />
                Room Unit Parameters
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Unit Number</span>
                <span className="font-bold text-slate-800 dark:text-slate-100 mt-1 block">Room {room.number}</span>
              </div>
              <div>
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Room Category</span>
                <span className="font-bold text-slate-800 dark:text-slate-100 mt-1 block">{roomType ? roomType.name : room.roomTypeId}</span>
              </div>
              <div>
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Current Status Badge</span>
                <div className="mt-1">
                  <RoomStatusBadge status={room.status} />
                </div>
              </div>
              <div>
                <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Assigned Housekeeping</span>
                <span className="font-bold text-slate-800 dark:text-slate-100 mt-1 block">
                  {room.housekeeperId ? `Staff #${room.housekeeperId}` : "None"}
                </span>
              </div>
              {room.status === "blocked" && (
                <div className="sm:col-span-2 p-3 bg-slate-50 dark:bg-slate-900 rounded-lg border">
                  <span className="block text-[9px] font-bold text-red-500 uppercase">Blocked Release Schedule</span>
                  <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mt-1">
                    Blocked for: <span className="font-bold text-slate-800 dark:text-slate-200">{room.blockedReason}</span> until {room.blockedUntil}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Create repair ticket form */}
          {room.status !== "blocked" && (
            <Card>
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                  <Hammer className="w-4 h-4 text-red-500" />
                  Log Maintenance ticket
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <form onSubmit={handleCreateTicket} className="space-y-4 text-xs font-semibold">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Issue Title</label>
                      <input
                        type="text"
                        required
                        className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                        placeholder="Leaking sink, Broken TV, etc."
                        value={mntTitle}
                        onChange={(e) => setMntTitle(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Priority Rating</label>
                      <select
                        className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                        value={mntPriority}
                        onChange={(e) => setMntPriority(e.target.value as any)}
                      >
                        <option value="low">Low Priority</option>
                        <option value="medium">Medium Priority</option>
                        <option value="high">High Priority</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Detailed Description</label>
                    <textarea
                      required
                      className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none min-h-[60px]"
                      placeholder="AC blower fan motor makes grinding noise, doesn't cool Room..."
                      value={mntDesc}
                      onChange={(e) => setMntDesc(e.target.value)}
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" className="text-xs bg-red-600 hover:bg-red-700 text-white font-bold flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5" />
                      Dispatch repair ticket
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar logs & Operations */}
        <div className="space-y-6">
          {/* Operations action desk */}
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-sm font-bold">Front-Desk Operations</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              {room.status === "dirty" && (
                <Button
                  onClick={() => assignHousekeeper(room.id, "HK-101")}
                  className="w-full text-xs bg-purple-600 hover:bg-purple-700 text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <Wrench className="w-4 h-4" />
                  Assign Engineer & Start Clean
                </Button>
              )}
              {room.status === "cleaning" && (
                <Button
                  onClick={() => {
                    assignHousekeeper(room.id, null)
                    updateRoomStatus(room.id, "available")
                  }}
                  className="w-full text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Mark Clean & Available
                </Button>
              )}
              {room.status === "available" && (
                <Button
                  onClick={() => updateRoomStatus(room.id, "dirty")}
                  className="w-full text-xs bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Flag Room Dirty
                </Button>
              )}
              {room.status !== "blocked" && room.status !== "occupied" && (
                <Button
                  onClick={() => setIsBlockModalOpen(true)}
                  className="w-full text-xs border border-red-500 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 font-bold flex items-center justify-center gap-1.5"
                  variant="outline"
                >
                  <Ban className="w-4 h-4" />
                  Block Unit from Bookings
                </Button>
              )}
              {room.status === "blocked" && (
                <Button
                  onClick={() => unblockRoom(room.id)}
                  className="w-full text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Release Blocked Room
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Audit log feeds timeline */}
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Room Operations Audit
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <RoomTimeline history={room.history} />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Block Modal */}
      <BlockRoomModal
        isOpen={isBlockModalOpen}
        roomId={room.id}
        roomNumber={room.number}
        onClose={() => setIsBlockModalOpen(false)}
        onConfirm={handleBlockConfirm}
      />
    </PageContainer>
  )
}
