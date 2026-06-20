import React, { useState } from "react"
import { useRoomStore, Room } from "@/infrastructure/store/room-store"
import { useTaskStore, HousekeepingTask } from "@/infrastructure/store/task-store"
import { useInspectionStore } from "@/infrastructure/store/inspection-store"
import { useAssignmentStore } from "@/infrastructure/store/assignment-store"
import { Card, CardHeader, CardTitle, CardContent } from "@smartflexi/shared-design-system"
import { ShieldCheck, ShieldAlert, Sparkles, User, Play, CheckCircle, Trash2, ArrowRight } from "lucide-react"

export default function RoomCleaningBoard() {
  const { rooms, updateRoomStatus, assignHousekeeper } = useRoomStore()
  const { tasks, createTask, updateTaskStatus, assignTask } = useTaskStore()
  const { logInspection } = useInspectionStore()
  const { staff } = useAssignmentStore()

  // Selected room for inspection logging dialog
  const [inspectRoomId, setInspectRoomId] = useState("")
  const [inspectionNotes, setInspectionNotes] = useState("")
  const [inspectionResult, setInspectionResult] = useState<"passed" | "failed">("passed")
  const [loggedIssue, setLoggedIssue] = useState("")
  const [issuesList, setIssuesList] = useState<string[]>([])

  // Segment rooms based on cleaning status
  // 1. Dirty: room status is "dirty"
  const dirtyRooms = rooms.filter((r) => r.status === "dirty")

  // 2. Cleaning: room status is "cleaning"
  const cleaningRooms = rooms.filter((r) => r.status === "cleaning")

  // 3. Cleaned (Pending Inspection): rooms that have a completed cleaning task but aren't available yet
  // Or rooms where a completed task is present
  const cleanedRooms = rooms.filter((r) => {
    // If room is occupied, available or blocked it shouldn't show here unless it has a completed task
    const completedTask = tasks.find((t) => t.roomId === r.id && t.status === "completed")
    return !!completedTask
  })

  // Filter out cleaned rooms from available to avoid duplication
  const readyRooms = rooms.filter((r) => {
    const isCleanedPending = tasks.some((t) => t.roomId === r.id && t.status === "completed")
    return r.status === "available" && !isCleanedPending
  })

  // Start cleaning action
  const handleStartCleaning = (room: Room) => {
    // 1. Find or create task
    const existingTask = tasks.find((t) => t.roomId === room.id && t.status !== "verified")
    let taskId = existingTask?.id

    if (!existingTask) {
      taskId = `HK-${Math.floor(1000 + Math.random() * 9000)}`
      createTask({
        id: taskId,
        title: "Standard Turn Clean",
        description: "Post checkout cleaning protocol.",
        roomId: room.id,
        roomNumber: room.number,
        priority: "medium",
        status: "in_progress",
        assignedStaffId: "ST-01", // Default staff
        dueDate: new Date().toISOString().slice(0, 10) + " 17:00",
        createdDate: new Date().toISOString().slice(0, 16).replace("T", " ")
      })
    } else {
      updateTaskStatus(taskId!, "in_progress")
      if (!existingTask.assignedStaffId) {
        assignTask(taskId!, "ST-01")
      }
    }

    // 2. Set room status to cleaning
    updateRoomStatus(room.id, "cleaning")
    assignHousekeeper(room.id, "ST-01")

    // Custom WS event
    window.dispatchEvent(new CustomEvent("ws-event-received", {
      detail: { type: "room.status.updated", payload: { id: room.id, status: "cleaning" } }
    }))
  }

  // Finish cleaning action
  const handleFinishCleaning = (room: Room) => {
    const activeTask = tasks.find((t) => t.roomId === room.id && t.status !== "verified")
    if (activeTask) {
      updateTaskStatus(activeTask.id, "completed")
    }

    // Set room to available as baseline but it remains in cleaned column awaiting supervisor review
    updateRoomStatus(room.id, "available")

    // Dispatch WS event
    window.dispatchEvent(new CustomEvent("ws-event-received", {
      detail: { type: "room.cleaned", payload: { id: room.id } }
    }))
  }

  // Add issue to inspection list
  const handleAddIssue = () => {
    if (!loggedIssue) return
    setIssuesList([...issuesList, loggedIssue])
    setLoggedIssue("")
  }

  // Submit Inspection Report
  const handleInspectSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inspectRoomId) return

    const room = rooms.find((r) => r.id === inspectRoomId)
    if (!room) return

    const activeTask = tasks.find((t) => t.roomId === room.id && t.status === "completed")

    const inspectionId = `INSP-${Math.floor(1000 + Math.random() * 9000)}`
    
    // Log inspection
    logInspection({
      id: inspectionId,
      roomId: room.id,
      roomNumber: room.number,
      inspectorId: "ST-04", // Supervisor ID
      inspectorName: "Ellen Ripley (Supervisor)",
      status: inspectionResult,
      notes: inspectionNotes,
      issuesLogged: inspectionResult === "failed" ? issuesList : [],
      inspectionDate: new Date().toISOString().slice(0, 16).replace("T", " ")
    })

    if (inspectionResult === "passed") {
      // Pass: mark task as verified, room status stays available
      if (activeTask) {
        updateTaskStatus(activeTask.id, "verified")
      }
      updateRoomStatus(room.id, "available", "Passed supervisor cleaning inspection.")
    } else {
      // Fail: task goes back to pending, room goes back to dirty
      if (activeTask) {
        updateTaskStatus(activeTask.id, "pending")
        assignTask(activeTask.id, null) // reset assignment due to failure
      }
      updateRoomStatus(room.id, "dirty", `Inspection failed: ${inspectionNotes}`)
    }

    // Reset fields
    setInspectRoomId("")
    setInspectionNotes("")
    setIssuesList([])
  }

  return (
    <div className="space-y-6 text-left">
      {/* Kanban Board Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* COLUMN 1: DIRTY */}
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 px-3 bg-red-500/10 text-red-600 rounded-lg border border-red-200 dark:border-red-950/40">
            <span className="text-xs font-black uppercase tracking-wider">Dirty Rooms</span>
            <span className="text-xs font-bold bg-white dark:bg-slate-900 border px-1.5 py-0.5 rounded">
              {dirtyRooms.length}
            </span>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {dirtyRooms.length === 0 ? (
              <p className="text-center py-8 text-[11px] text-slate-400 italic">No dirty rooms.</p>
            ) : (
              dirtyRooms.map((room) => (
                <Card key={room.id} className="border bg-white dark:bg-slate-950 shadow-sm">
                  <CardContent className="p-3.5 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Room {room.number}</span>
                      <span className="text-[9px] font-medium text-slate-400">Deluxe Room</span>
                    </div>
                    {room.notes && <p className="text-[10px] text-slate-400">{room.notes}</p>}
                    <button
                      onClick={() => handleStartCleaning(room)}
                      className="w-full flex items-center justify-center gap-1 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 text-[10px] font-extrabold uppercase transition-colors"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Start Clean
                    </button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* COLUMN 2: CLEANING */}
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 px-3 bg-amber-500/10 text-amber-600 rounded-lg border border-amber-200 dark:border-amber-950/40">
            <span className="text-xs font-black uppercase tracking-wider">Cleaning</span>
            <span className="text-xs font-bold bg-white dark:bg-slate-900 border px-1.5 py-0.5 rounded">
              {cleaningRooms.length}
            </span>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {cleaningRooms.length === 0 ? (
              <p className="text-center py-8 text-[11px] text-slate-400 italic">No active cleaning.</p>
            ) : (
              cleaningRooms.map((room) => (
                <Card key={room.id} className="border bg-white dark:bg-slate-950 shadow-sm">
                  <CardContent className="p-3.5 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Room {room.number}</span>
                      <span className="text-[9px] font-medium text-amber-500">In Progress</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <User className="w-3.5 h-3.5" />
                      <span>David Miller</span>
                    </div>
                    <button
                      onClick={() => handleFinishCleaning(room)}
                      className="w-full flex items-center justify-center gap-1 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-extrabold uppercase transition-colors"
                    >
                      <CheckCircle className="w-3 h-3" />
                      Finish Clean
                    </button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* COLUMN 3: CLEANED (PENDING AUDIT) */}
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 px-3 bg-blue-500/10 text-blue-600 rounded-lg border border-blue-200 dark:border-blue-950/40">
            <span className="text-xs font-black uppercase tracking-wider">Cleaned</span>
            <span className="text-xs font-bold bg-white dark:bg-slate-900 border px-1.5 py-0.5 rounded">
              {cleanedRooms.length}
            </span>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {cleanedRooms.length === 0 ? (
              <p className="text-center py-8 text-[11px] text-slate-400 italic">No rooms pending audit.</p>
            ) : (
              cleanedRooms.map((room) => (
                <Card key={room.id} className="border bg-white dark:bg-slate-950 shadow-sm">
                  <CardContent className="p-3.5 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Room {room.number}</span>
                      <span className="text-[9px] font-bold text-blue-500">Awaiting Audit</span>
                    </div>
                    <button
                      onClick={() => setInspectRoomId(room.id)}
                      className="w-full flex items-center justify-center gap-1 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 text-[10px] font-extrabold uppercase transition-colors"
                    >
                      Audit Cleanliness
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* COLUMN 4: READY */}
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 px-3 bg-green-500/10 text-green-600 rounded-lg border border-green-200 dark:border-green-950/40">
            <span className="text-xs font-black uppercase tracking-wider">Ready / Available</span>
            <span className="text-xs font-bold bg-white dark:bg-slate-900 border px-1.5 py-0.5 rounded">
              {readyRooms.length}
            </span>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {readyRooms.length === 0 ? (
              <p className="text-center py-8 text-[11px] text-slate-400 italic">No ready rooms.</p>
            ) : (
              readyRooms.map((room) => (
                <Card key={room.id} className="border bg-white dark:bg-slate-950 shadow-sm border-green-200 dark:border-green-900/50">
                  <CardContent className="p-3.5 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Room {room.number}</span>
                      <span className="text-[9px] font-black text-green-600 flex items-center gap-0.5">
                        <Sparkles className="w-3 h-3" />
                        Ready
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 italic">Inspected & cleared for incoming check-in.</p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>

      {/* INSPECTION REPORT MODAL DIALOG */}
      {inspectRoomId && (
        <div className="fixed inset-0 bg-black/55 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-950 rounded-xl border max-w-md w-full p-5 shadow-xl space-y-4">
            <div className="flex justify-between items-center pb-2 border-b">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Log Cleanliness Audit for Room {rooms.find((r) => r.id === inspectRoomId)?.number}
              </h4>
              <button onClick={() => setInspectRoomId("")} className="text-xs text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleInspectSubmit} className="space-y-4">
              {/* Result choice */}
              <div>
                <label className="block text-[9px] font-bold text-slate-400 uppercase">Audit Assessment</label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => setInspectionResult("passed")}
                    className={`py-1.5 text-xs font-semibold rounded border flex items-center justify-center gap-1 ${
                      inspectionResult === "passed"
                        ? "bg-green-500/10 border-green-500 text-green-600"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Passed Audit
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectionResult("failed")}
                    className={`py-1.5 text-xs font-semibold rounded border flex items-center justify-center gap-1 ${
                      inspectionResult === "failed"
                        ? "bg-rose-500/10 border-rose-500 text-rose-600"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Failed Audit
                  </button>
                </div>
              </div>

              {/* Remarks notes */}
              <div>
                <label className="block text-[9px] font-bold text-slate-400 uppercase">Supervisor Observations</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Clean bedding sheets, restroom spotless"
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                />
              </div>

              {/* Log Issues if failed */}
              {inspectionResult === "failed" && (
                <div className="space-y-2 animate-in slide-in-from-top-2 duration-200">
                  <label className="block text-[9px] font-bold text-slate-400 uppercase">Record Issues Log</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. Dust on floor mirror"
                      value={loggedIssue}
                      onChange={(e) => setLoggedIssue(e.target.value)}
                      className="w-full px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddIssue}
                      className="px-2.5 py-1 bg-slate-900 text-white rounded text-[10px] font-bold uppercase"
                    >
                      Add
                    </button>
                  </div>

                  {issuesList.length > 0 && (
                    <ul className="list-disc pl-5 text-[10px] text-slate-500 space-y-0.5">
                      {issuesList.map((issue, idx) => (
                        <li key={idx} className="flex justify-between items-center">
                          <span>{issue}</span>
                          <button
                            type="button"
                            onClick={() => setIssuesList(issuesList.filter((_, i) => i !== idx))}
                            className="text-[9px] text-rose-500 hover:underline"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Submit / Cancel Buttons */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInspectRoomId("")}
                  className="w-1/2 py-1.5 text-xs font-semibold rounded border"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-1.5 text-xs font-bold rounded bg-slate-900 text-white hover:bg-slate-800 uppercase"
                >
                  Submit Audit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
