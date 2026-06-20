"use client"

import React, { useState } from "react"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useInspectionStore, RoomInspection } from "@/infrastructure/store/inspection-store"
import InspectionCard from "@/components/housekeeping/InspectionCard"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { ShieldCheck, ShieldAlert, CheckSquare, Search, Filter } from "lucide-react"

export default function HousekeepingInspectionsPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { inspections, logInspection } = useInspectionStore()

  // Local state filters
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("ALL")

  const filteredInspections = inspections.filter((insp) => {
    const matchSearch =
      insp.roomNumber.includes(searchTerm) ||
      insp.inspectorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      insp.notes.toLowerCase().includes(searchTerm.toLowerCase())

    const matchStatus = statusFilter === "ALL" || insp.status === statusFilter
    return matchSearch && matchStatus
  })

  // Calculations
  const totalAudits = inspections.length
  const passedAudits = inspections.filter((i) => i.status === "passed").length
  const failedAudits = totalAudits - passedAudits
  const passRate = totalAudits > 0 ? Math.round((passedAudits / totalAudits) * 100) : 100

  return (
    <PageContainer
      title="Supervisor Cleanliness Audits"
      description="Review room cleaning audits, supervisor approvals, check failure deficiencies, and logs history."
    >
      {/* Overview stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Audits logged</span>
              <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">{totalAudits}</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-600">
              <CheckSquare className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inspections Pass Rate</span>
              <h3 className="text-2xl font-black text-green-600 dark:text-green-400">{passRate}%</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-green-500/10 text-green-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Passed Checkpoints</span>
              <h3 className="text-2xl font-black text-slate-850 dark:text-slate-100">{passedAudits} Passed</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-green-500/10 text-green-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 dark:bg-slate-900/40">
          <CardContent className="p-4 flex items-center justify-between text-left">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Failed Audits</span>
              <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400">{failedAudits} Failed</h3>
            </div>
            <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-600">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Options */}
      <Card className="mb-6">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-48 sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search room number or comments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 text-left">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
              >
                <option value="ALL">All Inspection Results</option>
                <option value="passed">Passed</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grid List */}
      {filteredInspections.length === 0 ? (
        <div className="text-center py-12 text-slate-450 border rounded-xl bg-white dark:bg-slate-950">
          No cleanliness audit reports match the criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
          {filteredInspections.map((insp) => (
            <InspectionCard key={insp.id} inspection={insp} />
          ))}
        </div>
      )}
    </PageContainer>
  )
}
