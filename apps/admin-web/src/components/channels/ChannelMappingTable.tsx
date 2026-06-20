"use client"

import React, { useState } from "react"
import { useMappingStore, RoomMapping } from "@/infrastructure/store/mapping-store"
import { useChannelStore } from "@/infrastructure/store/channel-store"
import { Button } from "@smartflexi/shared-design-system"
import { Search, Plus, Trash2, CheckCircle, AlertTriangle, RefreshCw, Key } from "lucide-react"

export default function ChannelMappingTable() {
  const { mappings, addMapping, removeMapping, validateAllMappings } = useMappingStore()
  const { activeChannels } = useChannelStore()

  const [searchTerm, setSearchTerm] = useState("")
  const [isAdding, setIsAdding] = useState(false)

  // Form states
  const [localRoomTypeId, setLocalRoomTypeId] = useState("RT-STANDARD")
  const [localRoomTypeName, setLocalRoomTypeName] = useState("Standard Room")
  const [channelId, setChannelId] = useState("")
  const [channelRoomId, setChannelRoomId] = useState("")
  const [channelRoomName, setChannelRoomName] = useState("")
  const [maxOccupancy, setMaxOccupancy] = useState<number>(2)

  const handleAddMapping = (e: React.FormEvent) => {
    e.preventDefault()
    if (!channelId || !channelRoomId || !channelRoomName) return

    const newMapping: RoomMapping = {
      id: "MAP-" + Math.floor(500 + Math.random() * 500),
      localRoomTypeId,
      localRoomTypeName,
      channelId,
      channelRoomId,
      channelRoomName,
      maxOccupancy,
      isValid: true,
      lastValidated: new Date().toISOString().slice(0, 16).replace("T", " ")
    }

    addMapping(newMapping)
    setChannelId("")
    setChannelRoomId("")
    setChannelRoomName("")
    setIsAdding(false)
    alert("New room type mapping created.")
  }

  // Filter
  const filteredMappings = mappings.filter((m) => {
    return (
      m.localRoomTypeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.channelRoomName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.channelRoomId.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })

  return (
    <div className="space-y-4 text-left">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-808 shadow-sm">
        <div className="relative w-full sm:max-w-xs">
          <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search mapping description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-medium placeholder-slate-400"
          />
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <Button
            onClick={validateAllMappings}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 text-[10px] font-bold py-2 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Validate Mappings
          </Button>
          <Button
            onClick={() => setIsAdding(!isAdding)}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold py-2 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Mapping
          </Button>
        </div>
      </div>

      {/* Add Mapping Form */}
      {isAdding && (
        <form
          onSubmit={handleAddMapping}
          className="p-5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm space-y-4 max-w-xl"
        >
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1">
            <Key className="w-4 h-4 text-blue-500" />
            New Room Mapping Setup
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Local Room Type</label>
              <select
                value={localRoomTypeId}
                onChange={(e) => {
                  setLocalRoomTypeId(e.target.value)
                  const opt = e.target.options[e.target.selectedIndex]
                  setLocalRoomTypeName(opt.text)
                }}
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
              >
                <option value="RT-STANDARD">Standard Queen</option>
                <option value="RT-DELUXE">Deluxe Suite</option>
                <option value="RT-PRE presidential">Presidential Suite</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Active Target Channel</label>
              <select
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                required
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
              >
                <option value="">-- Choose Channel --</option>
                {activeChannels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.channelName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Channel Room ID (Remote)</label>
              <input
                type="text"
                required
                placeholder="e.g. BK-STD-889"
                value={channelRoomId}
                onChange={(e) => setChannelRoomId(e.target.value)}
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Channel Room Name (Remote)</label>
              <input
                type="text"
                required
                placeholder="e.g. Standard King Bed"
                value={channelRoomName}
                onChange={(e) => setChannelRoomName(e.target.value)}
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">Max Occupancy</label>
              <input
                type="number"
                min="1"
                required
                value={maxOccupancy}
                onChange={(e) => setMaxOccupancy(parseInt(e.target.value) || 2)}
                className="w-full px-3 py-1.5 border rounded bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              onClick={() => setIsAdding(false)}
              className="bg-transparent hover:bg-slate-100 text-slate-500 text-[10px] font-bold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold"
            >
              Save Mapping
            </Button>
          </div>
        </form>
      )}

      {/* Mappings Table */}
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-450">
              <th className="py-3 px-4">Local Room Type</th>
              <th className="py-3 px-4">Channel Room ID</th>
              <th className="py-3 px-4">Channel Room Description</th>
              <th className="py-3 px-4 text-center">Occupancy Limit</th>
              <th className="py-3 px-4">Last Audited</th>
              <th className="py-3 px-4 text-center">Validation</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-150 dark:divide-slate-850">
            {filteredMappings.map((m) => (
              <tr
                key={m.id}
                className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors font-medium"
              >
                <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-250">
                  {m.localRoomTypeName}
                </td>
                <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">{m.channelRoomId}</td>
                <td className="py-3 px-4 text-slate-600 dark:text-slate-350">{m.channelRoomName}</td>
                <td className="py-3 px-4 text-center font-bold">{m.maxOccupancy} Guests</td>
                <td className="py-3 px-4 text-[10px] text-slate-450">{m.lastValidated}</td>
                <td className="py-3 px-4 text-center">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase border tracking-wider ${
                      m.isValid
                        ? "bg-emerald-55/10 text-emerald-600 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/50"
                        : "bg-rose-55/10 text-rose-600 border-rose-200 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/50"
                    }`}
                  >
                    {m.isValid ? (
                      <CheckCircle className="w-3 h-3 text-emerald-500" />
                    ) : (
                      <AlertTriangle className="w-3 h-3 text-rose-500" />
                    )}
                    {m.isValid ? "Mapped Valid" : "Mapping Error"}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => removeMapping(m.id)}
                    className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 transition-colors"
                    title="Delete mapping"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
