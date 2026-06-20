"use client"

import React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useInventoryStore } from "@/infrastructure/store/inventory-store"
import { Card, CardContent, Button } from "@smartflexi/shared-design-system"
import { ChevronLeft, Plus, Settings, Trash2, Tag, Users } from "lucide-react"

export default function RoomTypesPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { roomTypes, deleteRoomType } = useInventoryStore()

  return (
    <PageContainer
      title="Room Categories & Configurations"
      description="Manage property baseline definitions, capacities, amenities, and rate policies."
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

          {/* Create category */}
          <Link
            href={`/${locale}/inventory/room-types/create`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-sm transition-colors focus:outline-none"
          >
            <Plus className="w-3.5 h-3.5" />
            New Category
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
        {roomTypes.length === 0 ? (
          <div className="md:col-span-2 text-center py-12 text-slate-400 text-xs">
            No room categories defined in database.
          </div>
        ) : (
          roomTypes.map((rt) => (
            <Card key={rt.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex flex-col justify-between h-full space-y-4">
                <div className="space-y-2">
                  {/* Top */}
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] font-extrabold uppercase tracking-wide text-slate-400">
                        Code: {rt.code}
                      </span>
                      <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">{rt.name}</h4>
                    </div>
                    
                    <button
                      onClick={() => {
                        if (confirm(`Delete category ${rt.name} and clear all allotment overrides?`)) {
                          deleteRoomType(rt.id)
                        }
                      }}
                      className="p-1 rounded text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20"
                      title="Delete Category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Pricing and Capacity stats */}
                  <div className="grid grid-cols-3 gap-2 py-2 border-y border-slate-100 dark:border-slate-800/80 text-[10px] text-slate-500 font-semibold">
                    <div className="flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-blue-500" />
                      <span>Base: ${rt.basePrice}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Max Occ: {rt.capacity}</span>
                    </div>
                    <div className="text-right">
                      <span>Total Rooms: {rt.totalRooms}</span>
                    </div>
                  </div>

                  {/* Amenities */}
                  <div>
                    <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">
                      Standard Amenities
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {rt.amenities.map((am) => (
                        <span
                          key={am}
                          className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border text-[9px] text-slate-500 font-semibold"
                        >
                          {am}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </PageContainer>
  )
}
