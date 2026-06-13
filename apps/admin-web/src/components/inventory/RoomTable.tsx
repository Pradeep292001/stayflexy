import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useRoomStore, Room, RoomStatus } from "@/infrastructure/store/room-store"
import { useInventoryStore } from "@/infrastructure/store/inventory-store"
import RoomStatusBadge from "./RoomStatusBadge"
import { ArrowUpDown, ChevronLeft, ChevronRight, CheckCircle2, AlertTriangle, Play, Settings, Trash2, Ban } from "lucide-react"

interface RoomTableProps {
  onBlockRoom: (roomId: string) => void
}

export default function RoomTable({ onBlockRoom }: RoomTableProps) {
  const params = useParams()
  const locale = (params?.locale as string) || "en"
  
  const { rooms, updateRoomStatus, assignHousekeeper, unblockRoom, deleteRoom } = useRoomStore()
  const { roomTypes } = useInventoryStore()

  // States
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  const [typeFilter, setTypeFilter] = useState<string>("ALL")
  const [sortBy, setSortBy] = useState<string>("number")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc")
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 5

  // Apply filters
  const filteredRooms = rooms.filter((r) => {
    const matchSearch = r.number.includes(search) || r.notes.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === "ALL" || r.status === statusFilter
    const matchType = typeFilter === "ALL" || r.roomTypeId === typeFilter
    return matchSearch && matchStatus && matchType
  })

  // Apply sorting
  const sortedRooms = [...filteredRooms].sort((a, b) => {
    let valA = a[sortBy as keyof Room] || ""
    let valB = b[sortBy as keyof Room] || ""

    if (typeof valA === "string") valA = valA.toLowerCase()
    if (typeof valB === "string") valB = valB.toLowerCase()

    if (valA < valB) return sortOrder === "asc" ? -1 : 1
    if (valA > valB) return sortOrder === "asc" ? 1 : -1
    return 0
  })

  // Pagination bounds
  const totalItems = sortedRooms.length
  const totalPages = Math.ceil(totalItems / pageSize) || 1
  const paginatedRooms = sortedRooms.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const handleSort = (field: string) => {
    const order = sortBy === field && sortOrder === "asc" ? "desc" : "asc"
    setSortBy(field)
    setSortOrder(order)
  }

  return (
    <div className="space-y-4 text-left">
      {/* Filters toolbar */}
      <div className="flex flex-col md:flex-row gap-3 justify-between items-start md:items-center">
        <div className="w-full md:max-w-xs">
          <input
            type="text"
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 placeholder-slate-400 focus:outline-none"
            placeholder="Search rooms by number or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2 items-center w-full md:w-auto justify-end">
          {/* Status selector */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:outline-none"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="dirty">Dirty</option>
            <option value="cleaning">Cleaning</option>
            <option value="maintenance">Maintenance</option>
            <option value="blocked">Blocked</option>
          </select>

          {/* Room Type selector */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:outline-none"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">All Room Categories</option>
            {roomTypes.map((rt) => (
              <option key={rt.id} value={rt.id}>{rt.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid Container */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
                <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("number")}>
                  <div className="flex items-center gap-1">Room No. <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("roomTypeId")}>
                  <div className="flex items-center gap-1">Room Category <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="p-3">Housekeeping status</th>
                <th className="p-3">Assigned Staff</th>
                <th className="p-3">Notes & Observations</th>
                <th className="p-3 text-center">Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
              {paginatedRooms.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 select-none">
                    No properties units match filters.
                  </td>
                </tr>
              ) : (
                paginatedRooms.map((r) => {
                  const type = roomTypes.find((t) => t.id === r.roomTypeId)
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40 text-slate-700 dark:text-slate-300 transition-colors">
                      <td className="p-3 font-bold">
                        <Link href={`/${locale}/inventory/rooms/${r.id}`} className="text-blue-600 hover:underline">
                          Room {r.number}
                        </Link>
                      </td>
                      <td className="p-3 font-semibold">{type ? type.name : r.roomTypeId}</td>
                      <td className="p-3">
                        <RoomStatusBadge status={r.status} />
                      </td>
                      <td className="p-3 font-medium text-slate-500">
                        {r.housekeeperId ? `Staff #${r.housekeeperId}` : "Unassigned"}
                      </td>
                      <td className="p-3 max-w-xs truncate font-medium text-slate-400" title={r.notes}>
                        {r.status === "blocked" && r.blockedReason ? `[Blocked: ${r.blockedReason}]` : r.notes || "None"}
                      </td>
                      <td className="p-3 flex justify-center gap-1.5 items-center">
                        {/* Start Cleaning */}
                        {r.status === "dirty" && (
                          <button
                            onClick={() => assignHousekeeper(r.id, "HK-102")}
                            className="p-1 rounded bg-purple-50 text-purple-600 hover:bg-purple-100 dark:bg-purple-950/20 dark:text-purple-400"
                            title="Start Cleaning"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                        )}
                        
                        {/* Finish Clean */}
                        {r.status === "cleaning" && (
                          <button
                            onClick={() => {
                              assignHousekeeper(r.id, null)
                              updateRoomStatus(r.id, "available")
                            }}
                            className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400"
                            title="Finish Clean"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}

                        {/* Dirty room */}
                        {r.status === "available" && (
                          <button
                            onClick={() => updateRoomStatus(r.id, "dirty")}
                            className="p-1 rounded bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-950/20 dark:text-amber-400"
                            title="Mark Dirty"
                          >
                            <AlertTriangle className="w-4 h-4" />
                          </button>
                        )}

                        {/* Block room */}
                        {r.status !== "blocked" && r.status !== "occupied" && (
                          <button
                            onClick={() => onBlockRoom(r.id)}
                            className="p-1 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"
                            title="Block Unit"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        )}

                        {/* Unblock room */}
                        {r.status === "blocked" && (
                          <button
                            onClick={() => unblockRoom(r.id)}
                            className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400"
                            title="Unblock Room"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}

                        {/* Delete Unit */}
                        <button
                          onClick={() => {
                            if (confirm(`Remove room ${r.number} from database?`)) {
                              deleteRoom(r.id)
                            }
                          }}
                          className="p-1 rounded bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400"
                          title="Delete Room"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div className="flex justify-between items-center px-4 py-3 bg-slate-50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-900">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">
            Showing {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, totalItems)} of {totalItems} Rooms
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 disabled:opacity-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 disabled:opacity-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
