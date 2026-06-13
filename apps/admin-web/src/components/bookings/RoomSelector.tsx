"use client"

import React, { useState } from "react"

interface RoomConfig {
  type: string
  rate: number
  availableRooms: string[]
}

interface RoomSelectorProps {
  onSelect: (roomType: string, roomNumber: string, baseRate: number) => void
  selectedRoomNumber?: string
  selectedRoomType?: string
}

export default function RoomSelector({ onSelect, selectedRoomNumber, selectedRoomType }: RoomSelectorProps) {
  const [categories] = useState<RoomConfig[]>([
    { type: "Deluxe Suite", rate: 170, availableRooms: ["102", "103", "106"] },
    { type: "Executive Room", rate: 220, availableRooms: ["202", "205"] },
    { type: "Presidential Loft", rate: 300, availableRooms: ["301"] },
    { type: "Double Room", rate: 120, availableRooms: ["401", "403", "405"] }
  ])

  const [activeCategory, setActiveCategory] = useState<string>(selectedRoomType || categories[0].type)

  const selectedCategory = categories.find(c => c.type === activeCategory) || categories[0]

  const handleSelectRoom = (roomNum: string) => {
    onSelect(selectedCategory.type, roomNum, selectedCategory.rate)
  }

  return (
    <div className="space-y-4">
      {/* Category Selection Tabs */}
      <div className="flex gap-2.5 overflow-x-auto pb-1.5 border-b border-slate-100 dark:border-slate-800">
        {categories.map((c) => (
          <button
            key={c.type}
            type="button"
            onClick={() => setActiveCategory(c.type)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors focus:outline-none ${
              activeCategory === c.type
                ? "bg-blue-600 text-white shadow-sm"
                : "border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
            }`}
          >
            {c.type} (${c.rate}/n)
          </button>
        ))}
      </div>

      {/* Available Room Numbers Grid */}
      <div className="space-y-2 text-left">
        <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
          Available Rooms for {activeCategory}
        </span>
        <div className="grid grid-cols-4 gap-2">
          {selectedCategory.availableRooms.map((room) => {
            const isSelected = selectedRoomNumber === room && selectedRoomType === activeCategory
            return (
              <button
                key={room}
                type="button"
                onClick={() => handleSelectRoom(room)}
                className={`py-2 px-3 text-center rounded-lg text-xs font-semibold border transition-all ${
                  isSelected
                    ? "bg-blue-50 dark:bg-blue-950 border-blue-500 text-blue-600 dark:text-blue-400 font-extrabold shadow-sm"
                    : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300"
                }`}
              >
                Room {room}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
