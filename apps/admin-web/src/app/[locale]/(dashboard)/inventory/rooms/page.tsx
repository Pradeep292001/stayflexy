"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import RoomTable from "@/components/inventory/RoomTable"
import BlockRoomModal from "@/components/inventory/BlockRoomModal"
import { useRoomStore } from "@/infrastructure/store/room-store"
import { ChevronLeft, Plus } from "lucide-react"

export default function RoomsRegistryPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"
  
  const { rooms, blockRoom } = useRoomStore()

  // Modal control
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null)
  const [selectedRoomNumber, setSelectedRoomNumber] = useState<string | null>(null)

  const handleOpenBlockModal = (roomId: string) => {
    const room = rooms.find(r => r.id === roomId)
    if (room) {
      setSelectedRoomId(roomId)
      setSelectedRoomNumber(room.number)
    }
  }

  const handleBlockConfirm = (reason: string, untilDate: string) => {
    if (selectedRoomId) {
      blockRoom(selectedRoomId, reason, untilDate)
      
      // Dispatch local custom window event for real-time WebSocket simulations
      const room = rooms.find(r => r.id === selectedRoomId)
      if (room) {
        const customEvent = new CustomEvent("ws-event-received", {
          detail: { type: "room.status.updated", payload: { id: selectedRoomId, status: "blocked", notes: `Blocked: ${reason}` } }
        })
        window.dispatchEvent(customEvent)
      }
    }
  }

  return (
    <PageContainer
      title="Rooms Registry Desk"
      description="Manage property layout configurations, track operational room statuses, and trigger cleanups."
      action={
        <div className="flex gap-2">
          {/* Back to inventory */}
          <Link
            href={`/${locale}/inventory`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Inventory Console
          </Link>

          {/* Add physical room */}
          <Link
            href={`/${locale}/inventory/rooms/create`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-sm transition-colors focus:outline-none"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Room Unit
          </Link>
        </div>
      }
    >
      {/* Table grid */}
      <RoomTable onBlockRoom={handleOpenBlockModal} />

      {/* Block room overlay modal */}
      <BlockRoomModal
        isOpen={selectedRoomId !== null}
        roomId={selectedRoomId}
        roomNumber={selectedRoomNumber}
        onClose={() => setSelectedRoomId(null)}
        onConfirm={handleBlockConfirm}
      />
    </PageContainer>
  )
}
