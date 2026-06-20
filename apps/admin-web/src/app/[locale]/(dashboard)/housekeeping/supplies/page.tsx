"use client"

import React from "react"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useSupplyStore } from "@/infrastructure/store/supply-store"
import SupplyTable from "@/components/housekeeping/SupplyTable"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { Package, AlertTriangle, CheckCircle2, ShoppingCart } from "lucide-react"

export default function HousekeepingSuppliesPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { supplies } = useSupplyStore()

  // Calculations
  const totalItems = supplies.length
  const lowStockItems = supplies.filter((s) => s.quantity <= s.minQuantity)
  const lowStockCount = lowStockItems.length

  const linensCount = supplies.filter((s) => s.category === "linens").length
  const toiletriesCount = supplies.filter((s) => s.category === "toiletries").length

  return (
    <PageContainer
      title="Housekeeping Supplies Inventory"
      description="Track stock levels for guest toiletries, room linens, cleaning agents, beverages, and place replenishment requests."
    >
      {/* Supplies Overview KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Items Monitored</span>
              <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">{totalItems}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-600">
              <Package className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Critical Reorder Alerts</span>
              <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400">{lowStockCount}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Linens Categories</span>
              <h3 className="text-2xl font-black text-slate-850 dark:text-slate-100">{linensCount} Items</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-indigo-500/10 text-indigo-600">
              <Package className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Toiletries Categories</span>
              <h3 className="text-2xl font-black text-slate-850 dark:text-slate-100">{toiletriesCount} Items</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-600">
              <Package className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Critical Stocks Banner */}
      {lowStockCount > 0 && (
        <div className="mb-6 p-4 rounded-xl border border-rose-200 dark:border-rose-950/40 bg-rose-50/20 dark:bg-rose-950/10 text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 animate-bounce" />
              Inventory Shortage Alerts Active
            </h4>
            <p className="text-[10px] text-slate-500 leading-relaxed">
              We recommend placing restock purchases immediately. Items below minimum limits will impact cleaning service turnovers.
            </p>
          </div>
          <button
            onClick={() => alert("Restock order requests submitted to purchasing department.")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow-sm transition-colors focus:outline-none shrink-0"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Bulk Reorder Now
          </button>
        </div>
      )}

      {/* Embedded Table Component */}
      <SupplyTable />
    </PageContainer>
  )
}
