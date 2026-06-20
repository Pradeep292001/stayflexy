"use client"

import React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@smartflexi/shared-design-system"
import { useRoomStore } from "@/infrastructure/store/room-store"
import { useTaskStore } from "@/infrastructure/store/task-store"
import { useSupplyStore } from "@/infrastructure/store/supply-store"
import { useInspectionStore } from "@/infrastructure/store/inspection-store"
import { ClipboardList, UserCheck, Calendar, ShieldCheck, Package, TrendingUp, AlertTriangle, ArrowRight, Activity, HelpCircle } from "lucide-react"

export default function HousekeepingConsolePage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { rooms } = useRoomStore()
  const { tasks } = useTaskStore()
  const { supplies } = useSupplyStore()
  const { inspections } = useInspectionStore()

  // Calculated overview stats
  const dirtyCount = rooms.filter(r => r.status === "dirty").length
  const cleaningCount = rooms.filter(r => r.status === "cleaning").length
  const pendingAuditCount = tasks.filter(t => t.status === "completed").length
  const readyCount = rooms.filter(r => r.status === "available" && !tasks.some(t => t.roomId === r.id && t.status === "completed")).length
  const lowStockCount = supplies.filter(s => s.quantity <= s.minQuantity).length

  // Quick action navigation items
  const menuItems = [
    {
      title: "Cleaning Workboard",
      desc: "Drag-drop room cleanliness states from Dirty to Cleaning to Ready.",
      href: `/${locale}/housekeeping`,
      icon: Activity,
      color: "text-emerald-500 bg-emerald-500/10",
      isAnchor: false
    },
    {
      title: "Task Registry",
      desc: "Track priority levels, schedules, status pipelines and assignments.",
      href: `/${locale}/housekeeping/tasks`,
      icon: ClipboardList,
      color: "text-blue-500 bg-blue-500/10",
      isAnchor: true
    },
    {
      title: "Staff Assignments",
      desc: "Manage housekeeper workload balancing, roster shifts and schedules.",
      href: `/${locale}/housekeeping/assignments`,
      icon: UserCheck,
      color: "text-amber-500 bg-amber-500/10",
      isAnchor: true
    },
    {
      title: "Supervisor Inspections",
      desc: "Audit supervisor approvals, cleanliness checkpoints, and issue reports.",
      href: `/${locale}/housekeeping/inspections`,
      icon: ShieldCheck,
      color: "text-indigo-500 bg-indigo-500/10",
      isAnchor: true
    },
    {
      title: "Supplies Stock",
      desc: "Monitor toiletries, cleaning agents, linens levels and restock items.",
      href: `/${locale}/housekeeping/supplies`,
      icon: Package,
      color: "text-purple-500 bg-purple-500/10",
      isAnchor: true
    },
    {
      title: "Staff Shifts schedules",
      desc: "Calendar calendar view of morning, afternoon, and night shift details.",
      href: `/${locale}/housekeeping/schedules`,
      icon: Calendar,
      color: "text-slate-500 bg-slate-500/10",
      isAnchor: true
    }
  ]

  return (
    <PageContainer
      title="Housekeeping Console"
      description="Coordinate hotel cleanliness workflows, assign housekeeping staff, inspect rooms, and manage supplies inventory."
    >
      {/* 1. Statistics Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 text-left space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Dirty Rooms</span>
          <h3 className="text-2xl font-black text-rose-500">{dirtyCount}</h3>
        </div>
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 text-left space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Under Cleaning</span>
          <h3 className="text-2xl font-black text-amber-500">{cleaningCount}</h3>
        </div>
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 text-left space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pending Audits</span>
          <h3 className="text-2xl font-black text-blue-500">{pendingAuditCount}</h3>
        </div>
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 text-left space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Ready / Inspected</span>
          <h3 className="text-2xl font-black text-emerald-500">{readyCount}</h3>
        </div>
        <div className="p-4 rounded-xl border bg-white dark:bg-slate-950 text-left col-span-2 md:col-span-1 space-y-1 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Low Supplies</span>
            <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">{lowStockCount}</h3>
          </div>
          {lowStockCount > 0 && (
            <AlertTriangle className="w-6 h-6 text-rose-500 animate-pulse" />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Left column: Quick Actions Navigation */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {menuItems.map((item, index) => {
              const Icon = item.icon
              // The main cleaning workboard is the console index. In a real scenario we render it on the page directly or link to it
              return (
                <Card key={index} className="hover:shadow-md transition-shadow group">
                  <CardContent className="p-5 flex flex-col justify-between h-40">
                    <div className="space-y-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.color}`}>
                        <Icon className="w-4.5 h-4.5" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">{item.title}</h4>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
                    </div>
                    <div className="pt-2 flex justify-end">
                      {item.isAnchor ? (
                        <Link href={item.href} className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1 hover:underline">
                          Open Module
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                        </Link>
                      ) : (
                        <Link href={`/${locale}/housekeeping/tasks`} className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1 hover:underline">
                          View Workboard
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                        </Link>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>

        {/* Right column: Recent Inspections & Alerts */}
        <div className="space-y-6">
          {/* Active alerts box */}
          {lowStockCount > 0 && (
            <Card className="border-rose-200 dark:border-rose-900 bg-rose-50/20 dark:bg-rose-950/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4" />
                  Critical Stock Shortage
                </CardTitle>
                <CardDescription className="text-[10px]">Reorder alerts triggered for the following supplies:</CardDescription>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {supplies
                  .filter(s => s.quantity <= s.minQuantity)
                  .map(s => (
                    <div key={s.id} className="flex justify-between items-center text-[10px]">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{s.name}</span>
                      <span className="font-bold text-rose-500">{s.quantity} {s.unit} left</span>
                    </div>
                  ))}
              </CardContent>
            </Card>
          )}

          {/* Recent Inspections feed */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4.5 h-4.5 text-blue-600" />
                Cleanliness Audits Feed
              </CardTitle>
              <CardDescription className="text-[10px]">Logs recorded by supervisors during checks.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {inspections.slice(0, 3).map((insp) => {
                  const passed = insp.status === "passed"
                  return (
                    <div key={insp.id} className="p-3 text-[10px] space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-800 dark:text-slate-200">Room {insp.roomNumber}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase ${passed ? "bg-green-100 text-green-700 dark:bg-green-950/20" : "bg-rose-100 text-rose-700 dark:bg-rose-950/20"}`}>
                          {insp.status}
                        </span>
                      </div>
                      <p className="text-slate-400 truncate">{insp.notes}</p>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
