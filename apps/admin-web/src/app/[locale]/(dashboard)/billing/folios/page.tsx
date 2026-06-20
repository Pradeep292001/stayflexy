"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import FolioCard from "@/components/billing/FolioCard"
import { useFolioStore, Folio } from "@/infrastructure/store/folio-store"
import { Button } from "@smartflexi/shared-design-system"
import { Search, PlusCircle, AlertCircle } from "lucide-react"

export default function GuestFoliosPage() {
  const { folios, createFolio } = useFolioStore()
  const [searchTerm, setSearchTerm] = useState("")
  const [isCreating, setIsCreating] = useState(false)

  // walk-in guest folio states
  const [guestName, setGuestName] = useState("")
  const [roomNumber, setRoomNumber] = useState("")

  const handleCreateFolio = (e: React.FormEvent) => {
    e.preventDefault()
    if (!guestName || !roomNumber) return

    const newFolio: Folio = {
      id: "FOL-" + Math.floor(3000 + Math.random() * 1000),
      bookingId: "B-" + Math.floor(1000 + Math.random() * 9000),
      guestId: "G-" + Math.floor(5000 + Math.random() * 1000),
      guestName,
      roomNumber,
      charges: []
    }

    createFolio(newFolio)
    setGuestName("")
    setRoomNumber("")
    setIsCreating(false)
    alert(`Created folio ledger for room ${roomNumber}`)
  }

  // Filter logic
  const filteredFolios = folios.filter(
    (f) =>
      f.guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.roomNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.id.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <PageContainer
      title="Folio Management"
      description="Inspect guest room charge registers, audit add-on items, apply price adjustments, and process checkout invoices."
      action={
        <Button
          onClick={() => setIsCreating(!isCreating)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1"
        >
          <PlusCircle className="w-4 h-4" />
          Create Folio Profile
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Create walkin folio form */}
        {isCreating && (
          <form
            onSubmit={handleCreateFolio}
            className="p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-805 rounded-xl shadow-sm text-left space-y-4 max-w-md"
          >
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Create Walk-in Guest Folio
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Guest Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Charlie Brown"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Room Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 204"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                onClick={() => setIsCreating(false)}
                className="bg-transparent hover:bg-slate-100 text-slate-500 text-[10px] font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold"
              >
                Create
              </Button>
            </div>
          </form>
        )}

        {/* Filter / Search bar */}
        <div className="relative w-full sm:max-w-xs text-left">
          <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search room number, guest name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border rounded-lg bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-medium placeholder-slate-400"
          />
        </div>

        {/* List of active folios */}
        <div className="space-y-6">
          {filteredFolios.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-950 border rounded-xl text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-slate-350 dark:text-slate-650" />
              <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Folios Located</h4>
              <p className="text-xs text-slate-400 max-w-xs">
                We couldn't locate any active guest room folios matching your query.
              </p>
            </div>
          ) : (
            filteredFolios.map((folio) => (
              <FolioCard key={folio.id} folio={folio} />
            ))
          )}
        </div>
      </div>
    </PageContainer>
  )
}
