"use client"

import React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { Card, CardContent, CardHeader, CardTitle, Button } from "@smartflexi/shared-design-system"
import { useRoomStore } from "@/infrastructure/store/room-store"
import { useInventoryStore } from "@/infrastructure/store/inventory-store"
import { useMaintenanceStore } from "@/infrastructure/store/maintenance-store"
import { Bed, Hammer, Ban, Calendar, Plus, List, ShieldCheck, Settings } from "lucide-react"

export default function InventoryDashboardPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { rooms } = useRoomStore()
  const { roomTypes } = useInventoryStore()
  const { tickets } = useMaintenanceStore()

  // Calculate metrics
  const totalRooms = rooms.length
  const availableRooms = rooms.filter(r => r.status === "available").length
  const occupiedRooms = rooms.filter(r => r.status === "occupied").length
  const dirtyRooms = rooms.filter(r => r.status === "dirty" || r.status === "cleaning").length
  const maintenanceRooms = rooms.filter(r => r.status === "maintenance").length
  const blockedRooms = rooms.filter(r => r.status === "blocked").length

  const activeTicketsCount = tickets.filter(t => t.status !== "resolved").length

  return (
    <PageContainer
      title="Inventory & Room Console"
      description="Manage room categories, allotments, maintenance schedules, and housekeeping blockouts."
      action={
        <div className="flex gap-2">
          {/* Create room type */}
          <Link
            href={`/${locale}/inventory/room-types/create`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <Plus className="w-3.5 h-3.5" />
            New Room Category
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
      {/* Grid statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 text-left">
          <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">Total Rooms</span>
          <span className="text-2xl font-black text-slate-800 dark:text-slate-100">{totalRooms}</span>
        </div>
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 text-left">
          <span className="block text-[9px] font-bold text-emerald-500 uppercase">Available</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{availableRooms}</span>
        </div>
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 text-left">
          <span className="block text-[9px] font-bold text-blue-500 uppercase">Occupied</span>
          <span className="text-2xl font-black text-blue-600 dark:text-blue-400">{occupiedRooms}</span>
        </div>
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 text-left">
          <span className="block text-[9px] font-bold text-amber-500 uppercase">Dirty / Cleaning</span>
          <span className="text-2xl font-black text-amber-600 dark:text-amber-400">{dirtyRooms}</span>
        </div>
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 text-left col-span-2 md:col-span-1">
          <span className="block text-[9px] font-bold text-red-500 uppercase">Maint. / Blocked</span>
          <span className="text-2xl font-black text-red-600 dark:text-red-400">
            {maintenanceRooms} / {blockedRooms}
          </span>
        </div>
      </div>

      {/* Main navigation panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
        {/* Rooms panel */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Bed className="w-4 h-4 text-blue-500" />
              Room Desk Manager
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs font-medium">
            <p className="text-slate-500 leading-relaxed">
              Register physical room units, assign housekeeping tasks, and track real-time room statuses.
            </p>
            <div className="pt-2">
              <Link href={`/${locale}/inventory/rooms`}>
                <Button className="w-full text-xs font-bold bg-slate-900 dark:bg-slate-100 dark:text-slate-900 text-white flex items-center justify-center gap-1.5">
                  <List className="w-3.5 h-3.5" />
                  View Rooms Registry
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Room Types panel */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Room Categories Config
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs font-medium">
            <p className="text-slate-500 leading-relaxed">
              Configure room types, set max capacities, assign standard amenities, and set baseline prices.
            </p>
            <div className="pt-2">
              <Link href={`/${locale}/inventory/room-types`}>
                <Button className="w-full text-xs font-bold bg-slate-900 dark:bg-slate-100 dark:text-slate-900 text-white flex items-center justify-center gap-1.5">
                  <Settings className="w-3.5 h-3.5" />
                  Configure Categories
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Availability calendar panel */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-purple-500" />
              Rates & Availability Matrix
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs font-medium">
            <p className="text-slate-500 leading-relaxed">
              Inspect property allotments grid. Set dynamic pricing rates overrides, block channels, and release inventory.
            </p>
            <div className="pt-2">
              <Link href={`/${locale}/inventory/availability`}>
                <Button className="w-full text-xs font-bold bg-slate-900 dark:bg-slate-100 dark:text-slate-900 text-white flex items-center justify-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Open Availability Grid
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Maintenance / Blocked panel */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Hammer className="w-4 h-4 text-red-500" />
              Maintenance & Blockouts Desk
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs font-medium">
            <p className="text-slate-500 leading-relaxed">
              Track room repairs, assign tasks to engineers, audit unresolved tickets ({activeTicketsCount} active), or block rooms from sale.
            </p>
            <div className="pt-2 grid grid-cols-2 gap-2">
              <Link href={`/${locale}/inventory/maintenance`}>
                <Button className="w-full text-xs font-bold bg-slate-900 dark:bg-slate-100 dark:text-slate-900 text-white flex items-center justify-center gap-1.5">
                  <Hammer className="w-3.5 h-3.5" />
                  Repairs Board
                </Button>
              </Link>
              <Link href={`/${locale}/inventory/blocked-rooms`}>
                <Button className="w-full text-xs font-bold bg-slate-900 dark:bg-slate-100 dark:text-slate-900 text-white flex items-center justify-center gap-1.5">
                  <Ban className="w-3.5 h-3.5" />
                  Blocked Units
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
