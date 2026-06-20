"use client"

import React, { useState } from "react"
import { usePlaygroundStore } from "@/infrastructure/store/playground-store"
import { Plus, Trash2, Key } from "lucide-react"

export default function PlaygroundPanel() {
  const { headers, setHeaders } = usePlaygroundStore()

  const [newKey, setNewKey] = useState("")
  const [newValue, setNewValue] = useState("")

  const handleAddHeader = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newKey || !newValue) return

    setHeaders([...headers, { key: newKey, value: newValue }])
    setNewKey("")
    setNewValue("")
  }

  const handleRemoveHeader = (index: number) => {
    setHeaders(headers.filter((_, idx) => idx !== index))
  }

  return (
    <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 p-5 rounded-xl shadow-sm text-left space-y-4">
      <h3 className="text-xs font-black uppercase tracking-wider text-slate-850 dark:text-slate-250 flex items-center gap-1.5 pb-2 border-b">
        <Key className="w-4.5 h-4.5 text-blue-500" />
        Configure Authentication & Headers
      </h3>

      {/* Header List */}
      <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1">
        {headers.length === 0 ? (
          <div className="text-slate-400 italic text-xs py-4 text-center">No headers configured.</div>
        ) : (
          headers.map((header, idx) => (
            <div key={idx} className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900 border rounded p-2 text-xs font-mono">
              <span className="font-bold text-slate-800 dark:text-slate-200 w-1/3 truncate">{header.key}</span>
              <span className="text-slate-500 w-1/2 truncate">{header.value}</span>
              <button
                type="button"
                onClick={() => handleRemoveHeader(idx)}
                className="p-1 rounded hover:bg-rose-50 text-rose-500 ml-auto shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Add Header Inline Form */}
      <form onSubmit={handleAddHeader} className="flex gap-2">
        <input
          type="text"
          required
          placeholder="Header Key"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          className="w-1/3 px-2 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-808 text-xs focus:ring-1 focus:ring-blue-500"
        />
        <input
          type="text"
          required
          placeholder="Header Value"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          className="flex-1 px-2 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-808 text-xs focus:ring-1 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="p-2 rounded bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 flex items-center justify-center shrink-0"
        >
          <Plus className="w-4.5 h-4.5" />
        </button>
      </form>
    </div>
  )
}
