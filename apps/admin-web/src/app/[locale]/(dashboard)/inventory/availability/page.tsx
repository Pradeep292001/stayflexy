"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import AvailabilityCalendar from "@/components/inventory/AvailabilityCalendar"
import InventoryMatrix from "@/components/inventory/InventoryMatrix"
import { useInventoryStore } from "@/infrastructure/store/inventory-store"
import { useAvailabilityStore } from "@/infrastructure/store/availability-store"
import { ChevronLeft, Plus, Calendar, Edit3, Settings } from "lucide-react"

export default function AvailabilityGridPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { roomTypes, bulkUpdateAllotments } = useInventoryStore()
  const { currentDate } = useAvailabilityStore()

  // Bulk update fields
  const [targetRoomTypeId, setTargetRoomTypeId] = useState(roomTypes[0]?.id || "")
  const [startDate, setStartDate] = useState(currentDate)
  const [endDate, setEndDate] = useState(new Date(Date.now() + 86400000 * 5).toISOString().split("T")[0])
  const [newCount, setNewCount] = useState("")
  const [newPrice, setNewPrice] = useState("")

  const handleBulkUpdate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetRoomTypeId || !startDate || !endDate) return

    const updates: any = {}
    if (newCount !== "") updates.availableCount = parseInt(newCount)
    if (newPrice !== "") updates.price = parseFloat(newPrice)

    if (Object.keys(updates).length > 0) {
      bulkUpdateAllotments(startDate, endDate, targetRoomTypeId, updates)
      
      // Dispatch custom WS simulation
      const customEvent = new CustomEvent("ws-event-received", {
        detail: {
          type: "inventory.updated",
          payload: {
            date: startDate,
            roomTypeId: targetRoomTypeId,
            price: updates.price,
            availableCount: updates.availableCount
          }
        }
      })
      window.dispatchEvent(customEvent)

      setNewCount("")
      setNewPrice("")
      alert("Bulk allotments overridden successfully.")
    }
  }

  return (
    <PageContainer
      title="Availability Calendar & Matrix"
      description="Inspect active week-by-week allotments occupancy rates, block channels, or override rates inline."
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
      <div className="space-y-6">
        {/* Availability Calendar view */}
        <AvailabilityCalendar />

        {/* Bulk Update Controls */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900/40 rounded-xl border text-left text-xs font-semibold space-y-3">
          <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Settings className="w-4 h-4 text-blue-500" />
            Bulk Rates & Allotment Manager
          </h4>
          <form onSubmit={handleBulkUpdate} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Room Category</label>
              <select
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border bg-white dark:bg-slate-950 focus:outline-none"
                value={targetRoomTypeId}
                onChange={(e) => setTargetRoomTypeId(e.target.value)}
              >
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>{rt.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Start Date</label>
              <input
                type="date"
                required
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border bg-white dark:bg-slate-950 focus:outline-none"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">End Date</label>
              <input
                type="date"
                required
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border bg-white dark:bg-slate-950 focus:outline-none"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Rate ($)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="Rate"
                  className="w-full mt-1 px-2 py-1.5 text-xs rounded-md border bg-white dark:bg-slate-950 focus:outline-none text-center"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Allotment</label>
                <input
                  type="number"
                  min="0"
                  placeholder="Count"
                  className="w-full mt-1 px-2 py-1.5 text-xs rounded-md border bg-white dark:bg-slate-950 focus:outline-none text-center"
                  value={newCount}
                  onChange={(e) => setNewCount(e.target.value)}
                />
              </div>
            </div>
            <div>
              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-1.5 text-xs rounded-md transition-colors shadow-sm focus:outline-none"
              >
                Apply Overrides
              </button>
            </div>
          </form>
        </div>

        {/* Editable Inline Overrides matrix */}
        <InventoryMatrix />
      </div>
    </PageContainer>
  )
}
