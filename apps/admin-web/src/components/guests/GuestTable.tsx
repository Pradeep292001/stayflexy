import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useGuestStore, Guest } from "@/infrastructure/store/guest-store"
import { useGuestFilterStore } from "@/infrastructure/store/guest-filter-store"
import TagBadge from "./TagBadge"
import { ArrowUpDown, ChevronLeft, ChevronRight, User, Settings, Trash2, Mail, Phone, Ban, CheckCircle2 } from "lucide-react"

export default function GuestTable() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"
  
  const { guests, updateGuest, deleteGuest } = useGuestStore()
  const { filters, setSearch, setVipStatus, setLoyaltyTier, setNationality, setVisitFrequency, setActiveStatus, setSorting } = useGuestFilterStore()

  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 5

  const [visibleColumns, setVisibleColumns] = useState({
    id: true,
    name: true,
    contact: true,
    nationality: true,
    tier: true,
    frequency: true,
    status: true,
    actions: true
  })

  // Gather unique nationalities
  const nationalities = Array.from(new Set(guests.map(g => g.nationality))).filter(Boolean)

  // Apply filters
  const filteredGuests = guests.filter((g) => {
    const matchSearch =
      g.name.toLowerCase().includes(filters.search.toLowerCase()) ||
      g.email.toLowerCase().includes(filters.search.toLowerCase()) ||
      g.id.toLowerCase().includes(filters.search.toLowerCase())

    const matchVip =
      filters.vipStatus === "ALL" ||
      (filters.vipStatus === "VIP" && g.isVip) ||
      (filters.vipStatus === "REGULAR" && !g.isVip)

    const matchTier = filters.loyaltyTier === "ALL" || g.loyaltyTier === filters.loyaltyTier
    const matchNationality = filters.nationality === "ALL" || g.nationality === filters.nationality

    const matchFreq =
      filters.visitFrequency === "ALL" ||
      (filters.visitFrequency === "HIGH" && g.visitFrequency >= 3) ||
      (filters.visitFrequency === "LOW" && g.visitFrequency < 3)

    const matchActive =
      filters.activeStatus === "ALL" ||
      (filters.activeStatus === "ACTIVE" && g.isActive) ||
      (filters.activeStatus === "INACTIVE" && !g.isActive)

    return matchSearch && matchVip && matchTier && matchNationality && matchFreq && matchActive
  })

  // Apply sorting
  const sortedGuests = [...filteredGuests].sort((a, b) => {
    const key = filters.sortBy as keyof Guest
    let valA = a[key] || ""
    let valB = b[key] || ""

    if (typeof valA === "string") {
      valA = valA.toLowerCase()
      valB = (valB as string).toLowerCase()
    }

    if (valA < valB) return filters.sortOrder === "asc" ? -1 : 1
    if (valA > valB) return filters.sortOrder === "asc" ? 1 : -1
    return 0
  })

  // Paging
  const totalItems = sortedGuests.length
  const totalPages = Math.ceil(totalItems / pageSize) || 1
  const paginatedGuests = sortedGuests.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const handleSort = (field: string) => {
    const order = filters.sortBy === field && filters.sortOrder === "asc" ? "desc" : "asc"
    setSorting(field, order)
  }

  const handleExportCSV = () => {
    const headers = ["Guest ID,Name,Email,Phone,Nationality,Loyalty Tier,Visits,VIP Status,Active\n"]
    const rows = sortedGuests.map(
      (g) =>
        `${g.id},${g.name},${g.email},${g.phone},${g.nationality},${g.loyaltyTier},${g.visitFrequency},${g.isVip ? "Yes" : "No"},${g.isActive ? "Yes" : "No"}\n`
    )
    const blob = new Blob([...headers, ...rows], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.setAttribute("href", url)
    a.setAttribute("download", `Smartflexi-Guests-${new Date().toISOString().slice(0,10)}.csv`)
    a.click()
  }

  return (
    <div className="space-y-4 text-left">
      {/* Search & filters panel */}
      <div className="flex flex-col md:flex-row gap-3 justify-between items-start md:items-center">
        <div className="w-full md:max-w-xs">
          <input
            type="text"
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 placeholder-slate-400 focus:outline-none"
            placeholder="Search by Guest name, ID, or Email..."
            value={filters.search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2 items-center w-full md:w-auto justify-end">
          {/* VIP filter */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:outline-none"
            value={filters.vipStatus}
            onChange={(e) => setVipStatus(e.target.value as any)}
          >
            <option value="ALL">All VIP/Regular</option>
            <option value="VIP">VIP Guests</option>
            <option value="REGULAR">Regular Guests</option>
          </select>

          {/* Loyalty tier filter */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:outline-none"
            value={filters.loyaltyTier}
            onChange={(e) => setLoyaltyTier(e.target.value as any)}
          >
            <option value="ALL">All Tiers</option>
            <option value="GOLD">Gold Members</option>
            <option value="SILVER">Silver Members</option>
            <option value="BRONZE">Bronze Members</option>
            <option value="NONE">No Tier</option>
          </select>

          {/* Nationality */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:outline-none"
            value={filters.nationality}
            onChange={(e) => setNationality(e.target.value)}
          >
            <option value="ALL">All Nationalities</option>
            {nationalities.map(nat => (
              <option key={nat} value={nat}>{nat}</option>
            ))}
          </select>

          {/* Frequency */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:outline-none"
            value={filters.visitFrequency}
            onChange={(e) => setVisitFrequency(e.target.value as any)}
          >
            <option value="ALL">All Visit Counts</option>
            <option value="HIGH">Frequent (3+ visits)</option>
            <option value="LOW">Occasional (&lt;3 visits)</option>
          </select>

          {/* Active status */}
          <select
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 text-xs focus:outline-none"
            value={filters.activeStatus}
            onChange={(e) => setActiveStatus(e.target.value as any)}
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active Profiles</option>
            <option value="INACTIVE">Inactive Profiles</option>
          </select>

          {/* CSV Exporter */}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* Grid visibility */}
      <div className="flex justify-end gap-2 text-[10px] text-slate-400 font-semibold mb-2">
        <span className="mr-1">Columns:</span>
        {Object.keys(visibleColumns).map((col) => (
          <button
            key={col}
            onClick={() => setVisibleColumns(prev => ({ ...prev, [col]: !prev[col as keyof typeof visibleColumns] }))}
            className={`px-1.5 py-0.5 rounded border transition-colors uppercase ${
              visibleColumns[col as keyof typeof visibleColumns]
                ? "border-blue-200 dark:border-blue-900 text-blue-500 bg-blue-500/5"
                : "border-slate-200 dark:border-slate-800 text-slate-400"
            }`}
          >
            {col}
          </button>
        ))}
      </div>

      {/* Table grid */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
                {visibleColumns.id && (
                  <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("id")}>
                    <div className="flex items-center gap-1">Guest ID <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.name && (
                  <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("name")}>
                    <div className="flex items-center gap-1">Name <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.contact && <th className="p-3">Contact info</th>}
                {visibleColumns.nationality && (
                  <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("nationality")}>
                    <div className="flex items-center gap-1">Nationality <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.tier && (
                  <th className="p-3 cursor-pointer select-none" onClick={() => handleSort("loyaltyTier")}>
                    <div className="flex items-center gap-1">Loyalty Tier <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.frequency && (
                  <th className="p-3 cursor-pointer select-none text-center" onClick={() => handleSort("visitFrequency")}>
                    <div className="flex items-center gap-1 justify-center">Visits <ArrowUpDown className="w-3 h-3" /></div>
                  </th>
                )}
                {visibleColumns.status && <th className="p-3">Status</th>}
                {visibleColumns.actions && <th className="p-3 text-center">Operations</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
              {paginatedGuests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 select-none">
                    No guest profiles match filters.
                  </td>
                </tr>
              ) : (
                paginatedGuests.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40 text-slate-700 dark:text-slate-300 transition-colors">
                    {visibleColumns.id && (
                      <td className="p-3 font-mono font-bold text-[10px]">
                        <Link href={`/${locale}/guests/${g.id}`} className="text-blue-600 hover:underline">
                          {g.id}
                        </Link>
                      </td>
                    )}
                    {visibleColumns.name && (
                      <td className="p-3 font-bold text-slate-800 dark:text-slate-200">
                        <div className="flex items-center gap-1">
                          {g.name}
                          {g.isVip && (
                            <span className="px-1 py-0.5 rounded bg-red-500/10 text-red-500 font-extrabold text-[7px] uppercase tracking-wider">
                              VIP
                            </span>
                          )}
                        </div>
                      </td>
                    )}
                    {visibleColumns.contact && (
                      <td className="p-3 space-y-0.5 font-medium text-slate-400">
                        <div className="flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          <span>{g.email}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          <span>{g.phone}</span>
                        </div>
                      </td>
                    )}
                    {visibleColumns.nationality && <td className="p-3 font-semibold">{g.nationality}</td>}
                    {visibleColumns.tier && (
                      <td className="p-3 font-bold">
                        <span className={`px-2 py-0.5 rounded border text-[9px] uppercase tracking-wide ${
                          g.loyaltyTier === "GOLD" ? "bg-amber-500/10 text-amber-600 border-amber-500/10" :
                          g.loyaltyTier === "SILVER" ? "bg-slate-300/15 text-slate-500 border-slate-300/20" :
                          g.loyaltyTier === "BRONZE" ? "bg-orange-500/10 text-orange-600 border-orange-500/10" :
                          "bg-slate-100 text-slate-400 border-slate-200"
                        }`}>
                          {g.loyaltyTier}
                        </span>
                      </td>
                    )}
                    {visibleColumns.frequency && <td className="p-3 font-bold text-center">{g.visitFrequency} stays</td>}
                    {visibleColumns.status && (
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold border ${
                          g.isActive 
                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/10"
                            : "bg-slate-100 text-slate-400 border-slate-200"
                        }`}>
                          {g.isActive ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </td>
                    )}
                    {visibleColumns.actions && (
                      <td className="p-3 flex justify-center gap-1.5 items-center">
                        {/* Toggle active */}
                        <button
                          onClick={() => updateGuest(g.id, { isActive: !g.isActive })}
                          className={`p-1 rounded ${
                            g.isActive 
                              ? "bg-slate-100 text-slate-500 hover:bg-slate-200"
                              : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                          }`}
                          title={g.isActive ? "Deactivate Profile" : "Activate Profile"}
                        >
                          {g.isActive ? <Ban className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                        </button>

                        {/* Edit profile link */}
                        <Link
                          href={`/${locale}/guests/edit/${g.id}`}
                          className="p-1 rounded bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"
                          title="Edit Profile"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                        </Link>

                        {/* Delete profile */}
                        <button
                          onClick={() => {
                            if (confirm(`Remove guest profile ${g.name} permanently?`)) {
                              deleteGuest(g.id)
                            }
                          }}
                          className="p-1 rounded bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400"
                          title="Delete Profile"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div className="flex justify-between items-center px-4 py-3 bg-slate-50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-900">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">
            Showing {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, totalItems)} of {totalItems} Profiles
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
