"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import POSCart from "@/components/billing/POSCart"
import { usePOSStore, Product } from "@/infrastructure/store/pos-store"
import { Search, Utensils, Scissors, GlassWater, Shirt, AlertCircle, ShoppingCart } from "lucide-react"

export default function POSOperationsPage() {
  const { catalog, addToCart } = usePOSStore()
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")

  // Filter products
  const filteredProducts = catalog.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = categoryFilter === "all" || product.category === categoryFilter
    return matchesSearch && matchesCategory
  })

  // Category Icon Map
  const categoryIcons: Record<string, React.ComponentType<{ className?: string }>> = {
    restaurant: Utensils,
    spa: Scissors,
    minibar: GlassWater,
    laundry: Shirt
  }

  const categoryColors: Record<string, string> = {
    restaurant: "text-amber-500 bg-amber-500/10",
    spa: "text-purple-500 bg-purple-500/10",
    minibar: "text-blue-500 bg-blue-500/10",
    laundry: "text-indigo-500 bg-indigo-500/10"
  }

  return (
    <PageContainer
      title="POS Terminal"
      description="Process retail orders, charge dining checks to guest room folios, run cash registers, and print receipts."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Left/Middle: Catalog & Filter */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filters Row */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-808 shadow-sm">
            {/* Search */}
            <div className="relative w-full sm:max-w-xs">
              <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 pointer-events-none">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Search catalog items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-medium placeholder-slate-400"
              />
            </div>

            {/* Department buttons */}
            <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
              <span className="text-[10px] uppercase font-bold text-slate-400 mr-1">Dept:</span>
              {["all", "restaurant", "spa", "minibar", "laundry"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1 text-[10px] font-bold rounded-lg border transition-all uppercase tracking-wider ${
                    categoryFilter === cat
                      ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                      : "bg-white text-slate-650 hover:bg-slate-50 border-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-800 dark:hover:bg-slate-900"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Items Grid */}
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-950 border rounded-xl text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-slate-350 dark:text-slate-650" />
              <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">Catalog Empty</h4>
              <p className="text-xs text-slate-400 max-w-xs">
                No products match the selected criteria in the database.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {filteredProducts.map((prod) => {
                const IconComponent = categoryIcons[prod.category] || ShoppingCart
                const colorStyle = categoryColors[prod.category] || "text-slate-500 bg-slate-500/10"
                return (
                  <div
                    key={prod.id}
                    onClick={() => addToCart(prod)}
                    className="p-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl hover:shadow-md cursor-pointer transition-all hover:scale-[1.01] flex flex-col justify-between h-32 select-none group"
                  >
                    <div className="flex justify-between items-start">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colorStyle}`}>
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <span className="font-mono text-[9px] text-slate-400 font-bold bg-slate-55/10 dark:bg-slate-900 px-1 py-0.5 rounded">
                        {prod.id}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-blue-500 transition-colors">
                        {prod.name}
                      </h4>
                      <div className="flex justify-between items-baseline">
                        <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                          {prod.category}
                        </span>
                        <span className="text-sm font-black text-slate-900 dark:text-slate-100 font-mono">
                          ${prod.price.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Right column: Cart Console */}
        <div className="lg:col-span-1">
          <POSCart />
        </div>
      </div>
    </PageContainer>
  )
}
