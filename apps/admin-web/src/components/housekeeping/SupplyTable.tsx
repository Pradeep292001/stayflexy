import React, { useState } from "react"
import { useSupplyStore, SupplyItem } from "@/infrastructure/store/supply-store"
import { Plus, Minus, ShieldAlert, Package, ShoppingCart } from "lucide-react"

export default function SupplyTable() {
  const { supplies, updateSupplyStock, consumeSupply, addSupplyItem } = useSupplyStore()

  // Supply add item form fields
  const [newItemName, setNewItemName] = useState("")
  const [newItemCategory, setNewItemCategory] = useState<SupplyItem["category"]>("linens")
  const [newItemQty, setNewItemQty] = useState(10)
  const [newItemMinQty, setNewItemMinQty] = useState(5)
  const [newItemUnit, setNewItemUnit] = useState("pcs")
  const [showAddForm, setShowAddForm] = useState(false)

  const handleAddNewItem = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newItemName) return

    const newItemId = `S-${Math.floor(100 + Math.random() * 899)}`
    addSupplyItem({
      id: newItemId,
      name: newItemName,
      category: newItemCategory as any,
      quantity: newItemQty,
      minQuantity: newItemMinQty,
      unit: newItemUnit
    })

    // Reset fields
    setNewItemName("")
    setNewItemQty(10)
    setNewItemMinQty(5)
    setShowAddForm(false)
  }

  const categoryLabels: Record<SupplyItem["category"], string> = {
    linens: "Linens & Towels",
    toiletries: "Guest Toiletries",
    cleaning_agents: "Cleaning Agents",
    beverages: "Beverages & Mini-bar"
  }

  return (
    <div className="space-y-4 text-left">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
          <Package className="w-4.5 h-4.5 text-blue-600" />
          Housekeeping Stock Inventory
        </h3>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 text-[10px] font-bold uppercase transition-colors"
        >
          {showAddForm ? "Close Form" : "Add Inventory Item"}
        </button>
      </div>

      {/* Add Item Form */}
      {showAddForm && (
        <form onSubmit={handleAddNewItem} className="p-4 rounded-lg border bg-slate-50 dark:bg-slate-900/40 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end animate-in slide-in-from-top-2 duration-200">
          <div className="sm:col-span-2">
            <label className="block text-[9px] font-bold text-slate-400 uppercase">Item Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Toilet Paper Roll"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[9px] font-bold text-slate-400 uppercase">Category</label>
            <select
              value={newItemCategory}
              onChange={(e) => setNewItemCategory(e.target.value as any)}
              className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
            >
              <option value="linens">Linens & Towels</option>
              <option value="toiletries">Guest Toiletries</option>
              <option value="cleaning_agents">Cleaning Agents</option>
              <option value="beverages">Beverages & Mini-bar</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase">Qty</label>
              <input
                type="number"
                min="0"
                value={newItemQty}
                onChange={(e) => setNewItemQty(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full mt-1 px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[9px] font-bold text-slate-400 uppercase">Min Limit</label>
              <input
                type="number"
                min="0"
                value={newItemMinQty}
                onChange={(e) => setNewItemMinQty(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full mt-1 px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <div className="w-1/2">
              <label className="block text-[9px] font-bold text-slate-400 uppercase">Unit</label>
              <input
                type="text"
                value={newItemUnit}
                onChange={(e) => setNewItemUnit(e.target.value)}
                className="w-full mt-1 px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
              />
            </div>
            <button
              type="submit"
              className="w-1/2 h-8.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-[10px] font-bold uppercase transition-colors"
            >
              Add Item
            </button>
          </div>
        </form>
      )}

      {/* Supplies Grid Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <table className="w-full text-left text-xs text-slate-500 dark:text-slate-400">
          <thead className="text-[9px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/10 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-2.5 px-4">Item ID</th>
              <th className="py-2.5 px-4">Item Name</th>
              <th className="py-2.5 px-4">Category</th>
              <th className="py-2.5 px-4">Available Stock</th>
              <th className="py-2.5 px-4">Min Limit</th>
              <th className="py-2.5 px-4">Status Alert</th>
              <th className="py-2.5 px-4 text-right">Stock Adjustments</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
            {supplies.map((item) => {
              const isLowStock = item.quantity <= item.minQuantity

              return (
                <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-400">
                    {item.id}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">
                    {item.name}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-500 dark:text-slate-400">
                    {categoryLabels[item.category] || item.category}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-850 dark:text-slate-100">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-400">
                    {item.minQuantity} {item.unit}
                  </td>
                  <td className="py-3 px-4">
                    {isLowStock ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 text-[9px] font-extrabold uppercase animate-pulse">
                        <ShieldAlert className="w-3 h-3" />
                        Reorder Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-green-100 text-green-700 dark:bg-green-950/20 dark:text-green-400 text-[9px] font-extrabold uppercase">
                        Sufficient
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => consumeSupply(item.id, 1)}
                        className="p-1 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-500 hover:text-rose-500 transition-colors"
                        title="Consume 1 item"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => updateSupplyStock(item.id, item.quantity + 5)}
                        className="p-1 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-500 hover:text-green-600 transition-colors"
                        title="Restock +5 items"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
