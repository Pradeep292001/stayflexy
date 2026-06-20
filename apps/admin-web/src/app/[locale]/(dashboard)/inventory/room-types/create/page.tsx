"use client"

import React, { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useInventoryStore, RoomType } from "@/infrastructure/store/inventory-store"
import { useNotificationStore } from "@/infrastructure/store/notification-store"
import { Card, CardContent, Button } from "@smartflexi/shared-design-system"

export default function CreateRoomTypePage() {
  const router = useRouter()
  const routeParams = useParams()
  const locale = (routeParams?.locale as string) || "en"

  const { addRoomType } = useInventoryStore()
  const { addNotification } = useNotificationStore()

  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [basePrice, setBasePrice] = useState(120)
  const [capacity, setCapacity] = useState(2)
  const [totalRooms, setTotalRooms] = useState(10)
  const [amenitiesInput, setAmenitiesInput] = useState("Free Wi-Fi, Air Conditioning, TV")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !code || !basePrice) return

    const newId = `RT-${code.toUpperCase()}`
    const amenities = amenitiesInput.split(",").map(a => a.trim()).filter(Boolean)

    const newRt: RoomType = {
      id: newId,
      name,
      code: code.toUpperCase(),
      basePrice,
      capacity,
      amenities,
      totalRooms
    }

    addRoomType(newRt)
    addNotification("Category Registered", `Room Category ${name} configured`, "room")
    router.push(`/${locale}/inventory/room-types`)
  }

  return (
    <PageContainer
      title="Create Room Category"
      description="Define category labels, maximum capacity thresholds, and baseline rate policies."
    >
      <div className="max-w-md mx-auto w-full text-left">
        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
              {/* Name */}
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Superior Deluxe"
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              {/* Code */}
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Category Code</label>
                <input
                  type="text"
                  required
                  maxLength={5}
                  placeholder="e.g. SUP"
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>

              {/* Pricing, capacity, rooms counts */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Base Rate ($)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    value={basePrice}
                    onChange={(e) => setBasePrice(parseInt(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Max Occ.</label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    value={capacity}
                    onChange={(e) => setCapacity(parseInt(e.target.value) || 1)}
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Total Count</label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    value={totalRooms}
                    onChange={(e) => setTotalRooms(parseInt(e.target.value) || 1)}
                  />
                </div>
              </div>

              {/* Amenities */}
              <div>
                <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Standard Amenities (comma-separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Free Wi-Fi, Air Conditioning, Mini Bar"
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                  value={amenitiesInput}
                  onChange={(e) => setAmenitiesInput(e.target.value)}
                />
              </div>

              {/* Footer Actions */}
              <div className="flex gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <Button
                  type="button"
                  variant="outline"
                  className="w-1/2 text-xs"
                  onClick={() => router.push(`/${locale}/inventory/room-types`)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="w-1/2 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  Confirm Category
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
