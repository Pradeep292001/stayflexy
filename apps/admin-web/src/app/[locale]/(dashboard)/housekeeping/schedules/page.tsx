"use client"

import React, { useState } from "react"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useAssignmentStore, HousekeepingStaff } from "@/infrastructure/store/assignment-store"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { Calendar as CalendarIcon, Clock, User, PlusCircle, RefreshCw } from "lucide-react"

export default function HousekeepingSchedulesPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const { staff, updateStaffShift, updateStaffStatus, addStaff } = useAssignmentStore()

  // New staff scheduling form
  const [showForm, setShowForm] = useState(false)
  const [newStaffName, setNewStaffName] = useState("")
  const [newStaffRole, setNewStaffRole] = useState<HousekeepingStaff["role"]>("housekeeper")
  const [newStaffShift, setNewStaffShift] = useState<HousekeepingStaff["shift"]>("morning")
  const [newStaffHours, setNewStaffHours] = useState(40)

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newStaffName) return

    const newId = `ST-${Math.floor(100 + Math.random() * 899)}`
    addStaff({
      id: newId,
      name: newStaffName,
      role: newStaffRole,
      status: "active",
      shift: newStaffShift,
      weeklyHours: newStaffHours
    })

    setNewStaffName("")
    setShowForm(false)
  }

  // Days of week for roster visualization
  const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

  const shiftTimeRanges: Record<HousekeepingStaff["shift"], string> = {
    morning: "07:00 AM - 03:00 PM",
    afternoon: "03:00 PM - 11:00 PM",
    night: "11:00 PM - 07:00 AM"
  }

  return (
    <PageContainer
      title="Housekeeping Staff Schedules"
      description="Manage weekly cleaning shifts, roster housekeeping staff, and track workload capacity."
      action={
        <Button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
        >
          <PlusCircle className="w-3.5 h-3.5 mr-1" />
          Roster New Staff
        </Button>
      }
    >
      {/* Roster Form */}
      {showForm && (
        <div className="max-w-xl mx-auto w-full mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Roster New Housekeeping Staff</CardTitle>
              <CardDescription className="text-xs">Schedule shifts and capacity for new staff.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateStaff} className="space-y-4 text-left">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase">Staff Name</label>
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={newStaffName}
                      onChange={(e) => setNewStaffName(e.target.value)}
                      className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase">Role Type</label>
                    <select
                      value={newStaffRole}
                      onChange={(e) => setNewStaffRole(e.target.value as any)}
                      className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    >
                      <option value="housekeeper">Housekeeper</option>
                      <option value="supervisor">Supervisor</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase">Weekly Shift Roster</label>
                    <select
                      value={newStaffShift}
                      onChange={(e) => setNewStaffShift(e.target.value as any)}
                      className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    >
                      <option value="morning">Morning (07 AM - 03 PM)</option>
                      <option value="afternoon">Afternoon (03 PM - 11 PM)</option>
                      <option value="night">Night (11 PM - 07 AM)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase">Weekly Hours Capacity</label>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      value={newStaffHours}
                      onChange={(e) => setNewStaffHours(Math.max(1, parseInt(e.target.value) || 0))}
                      className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" className="text-xs" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold">
                    Schedule Member
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Roster and Calendar layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
        {/* Left Column: Shift Schedules Table */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <CalendarIcon className="w-4.5 h-4.5 text-blue-600" />
                Active Shift Roster
              </CardTitle>
              <CardDescription className="text-xs">Configure shifts schedule parameters for active staff.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-500 dark:text-slate-400">
                  <thead className="text-[9px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/10 border-b">
                    <tr>
                      <th className="py-2.5 px-4">Staff Member</th>
                      <th className="py-2.5 px-4">Roster Shift</th>
                      <th className="py-2.5 px-4">Shift Hours Range</th>
                      <th className="py-2.5 px-4">Weekly Limit</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {staff.map((member) => (
                      <tr key={member.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-700 dark:text-slate-300">{member.name}</span>
                            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{member.role}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={member.shift}
                            onChange={(e) => updateStaffShift(member.id, e.target.value as any)}
                            className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                          >
                            <option value="morning">Morning</option>
                            <option value="afternoon">Afternoon</option>
                            <option value="night">Night</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">
                          {shiftTimeRanges[member.shift]}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold">
                          {member.weeklyHours} hrs/wk
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => updateStaffStatus(member.id, member.status === "active" ? "off_duty" : "active")}
                            className={`px-2.5 py-1 rounded border text-[10px] font-bold ${
                              member.status === "active"
                                ? "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                                : "bg-green-50 text-green-600 border-green-200 hover:bg-green-100"
                            }`}
                          >
                            {member.status === "active" ? "Clock Out" : "Clock In"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: shift summary visualization */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <Clock className="w-4.5 h-4.5 text-blue-600" />
                Shift Summary Schedule
              </CardTitle>
              <CardDescription className="text-xs">Coverage metrics for today's operating cycles.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {["morning", "afternoon", "night"].map((shift) => {
                const workers = staff.filter((s) => s.shift === shift && s.status === "active")
                return (
                  <div key={shift} className="p-3 rounded-lg border bg-slate-50 dark:bg-slate-900/30 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        {shift} SHIFT
                      </span>
                      <span className="text-[10px] font-bold bg-white dark:bg-slate-950 border px-1.5 py-0.5 rounded text-blue-600 dark:text-blue-400">
                        {workers.length} On-Duty
                      </span>
                    </div>
                    <div className="space-y-1">
                      {workers.length === 0 ? (
                        <p className="text-[10px] text-slate-400 italic">No staff scheduled currently.</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {workers.map((w) => (
                            <span key={w.id} className="text-[9px] font-semibold bg-white dark:bg-slate-950 border rounded px-2 py-0.5 text-slate-600 dark:text-slate-300">
                              {w.name.split(" ")[0]}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
