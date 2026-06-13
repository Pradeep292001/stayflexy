"use client"

import React, { useState } from "react"

interface GuestProfile {
  id: string
  name: string
  email: string
  phone: string
  vip: boolean
}

interface GuestSelectorProps {
  onSelect: (guest: GuestProfile) => void
  selectedGuestId?: string
}

export default function GuestSelector({ onSelect, selectedGuestId }: GuestSelectorProps) {
  const [search, setSearch] = useState("")
  const [guestList] = useState<GuestProfile[]>([
    { id: "g-1", name: "John Doe", email: "john.doe@example.com", phone: "+1 555-0101", vip: true },
    { id: "g-2", name: "Jane Doe", email: "jane.doe@example.com", phone: "+1 555-0102", vip: false },
    { id: "g-3", name: "Bruce Wayne", email: "bruce@waynecorp.com", phone: "+1 555-0007", vip: true },
    { id: "g-4", name: "Diana Prince", email: "diana@museum.org", phone: "+1 555-0188", vip: false }
  ])

  const filteredGuests = guestList.filter((g) =>
    g.name.toLowerCase().includes(search.toLowerCase()) ||
    g.email.toLowerCase().includes(search.toLowerCase())
  )

  const selectedGuest = guestList.find(g => g.id === selectedGuestId)

  return (
    <div className="space-y-3">
      {selectedGuest ? (
        <div className="flex justify-between items-center p-3 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/20 dark:bg-blue-950/10 text-xs">
          <div>
            <div className="font-bold text-slate-800 dark:text-slate-200">
              {selectedGuest.name} {selectedGuest.vip && <span className="text-[9px] bg-amber-500 text-white font-bold px-1.5 py-0.5 rounded-full ml-1 uppercase">VIP</span>}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">{selectedGuest.email} | {selectedGuest.phone}</div>
          </div>
          <button
            type="button"
            className="text-[10px] text-red-500 hover:underline font-semibold"
            onClick={() => onSelect({ id: "", name: "", email: "", phone: "", vip: false })}
          >
            Change Guest
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <input
            type="text"
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="Search Guest CRM by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="border border-slate-200 dark:border-slate-800 rounded-lg max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-900 p-1">
            {filteredGuests.length === 0 ? (
              <p className="text-[10px] text-slate-400 text-center py-4 select-none">No guest profiles found.</p>
            ) : (
              filteredGuests.map((guest) => (
                <button
                  key={guest.id}
                  type="button"
                  onClick={() => onSelect(guest)}
                  className="w-full flex justify-between items-center px-2 py-2 text-left rounded-md hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
                >
                  <div>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{guest.name}</span>
                    <span className="block text-[9px] text-slate-400 font-light mt-0.5">{guest.email}</span>
                  </div>
                  {guest.vip && (
                    <span className="text-[8px] bg-amber-500 text-white px-1.5 py-0.5 rounded-full uppercase font-bold tracking-wide">
                      VIP
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
