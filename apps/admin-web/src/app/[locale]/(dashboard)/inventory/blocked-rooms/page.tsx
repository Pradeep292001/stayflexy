"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import RoomStatusBadge from "@/components/inventory/RoomStatusBadge"
import BlockRoomModal from "@/components/inventory/BlockRoomModal"
import { useRoomStore } from "@/infrastructure/store/room-store"
import { Card, CardContent, Button } from "@smartflexi/shared-design-system"
import { ChevronLeft, Ban, CheckCircle2, Calendar } from "lucide-react"

export default function BlockedRoomsPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { rooms, blockRoom, unblockRoom } = useRoomStore()

  // Modal control
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false)
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null)
  const [selectedRoomNumber, setSelectedRoomNumber] = useState<string | null>(null)

  const blockedRoomsList = rooms.filter(r => r.status === "blocked")
  const unblockedRoomsList = rooms.filter(r => r.status !== "blocked" && r.status !== "occupied")

  const handleOpenBlockModal = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const rId = e.target.value
    if (!rId) return
    const room = rooms.find(r => r.id === rId)
    if (room) {
      setSelectedRoomId(rId)
      setSelectedRoomNumber(room.number)
      setIsBlockModalOpen(true)
    }
    // reset select dropdown
    e.target.value = ""
  }

  const handleBlockConfirm = (reason: string, untilDate: string) => {
    if (selectedRoomId) {
      blockRoom(selectedRoomId, reason, untilDate)
      
      // WS simulation
      const customEvent = new CustomEvent("ws-event-received", {
        detail: { type: "room.status.updated", payload: { id: selectedRoomId, status: "blocked", notes: `Blocked: ${reason}` } }
      })
      window.dispatchEvent(customEvent)
    }
  }

  return (
    <PageContainer
      title="Blocked Units Desk"
      description="Block physical rooms from dynamic sales channels, override block reasons, or release rooms."
      action={
        <Link
          href={`/${locale}/inventory`}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Inventory Console
        </Link>
      }
    >
      <div className="space-y-6 text-left">
        {/* Quick Block workflow selector */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900/40 rounded-xl border flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center text-xs font-semibold">
          <div className="space-y-1">
            <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Ban className="w-4 h-4 text-red-500" />
              Quick Blockout Workflow
            </h4>
            <p className="text-slate-400 text-[11px] leading-normal font-medium">
              Choose a clean/available room unit and assign a blockout lock.
            </p>
          </div>
          <div>
            <select
              className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs focus:outline-none min-w-[180px]"
              defaultValue=""
              onChange={handleOpenBlockModal}
            >
              <option value="" disabled>Select Room Unit...</option>
              {unblockedRoomsList.map(r => (
                <option key={r.id} value={r.id}>Room {r.number} ({r.status})</option>
              ))}
            </select>
          </div>
        </div>

        {/* List of Blocked Rooms */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {blockedRoomsList.length === 0 ? (
            <div className="md:col-span-2 text-center py-12 text-slate-400 text-xs border border-dashed rounded-xl bg-white dark:bg-slate-950 select-none">
              No room units are currently blocked from inventory sales.
            </div>
          ) : (
            blockedRoomsList.map((r) => (
              <Card key={r.id}>
                <CardContent className="p-4 flex justify-between items-center text-xs font-semibold">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-slate-800 dark:text-slate-100">
                        Room {r.number}
                      </span>
                      <RoomStatusBadge status={r.status} />
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium leading-relaxed">
                      <div><span className="font-bold">Reason:</span> {r.blockedReason || "N/A"}</div>
                      <div className="flex items-center gap-1 mt-0.5 text-slate-400">
                        <Calendar className="w-3.5 h-3.5 text-blue-500" />
                        <span>Blocked until: {r.blockedUntil || "N/A"}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Button
                      onClick={() => {
                        unblockRoom(r.id)
                        
                        // WS simulation
                        const customEvent = new CustomEvent("ws-event-received", {
                          detail: { type: "room.status.updated", payload: { id: r.id, status: "available", notes: "Released" } }
                        })
                        window.dispatchEvent(customEvent)
                      }}
                      className="text-[10px] font-bold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Unblock
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Block Modal */}
      <BlockRoomModal
        isOpen={isBlockModalOpen}
        roomId={selectedRoomId}
        roomNumber={selectedRoomNumber}
        onClose={() => setIsBlockModalOpen(false)}
        onConfirm={handleBlockConfirm}
      />
    </PageContainer>
  )
}
