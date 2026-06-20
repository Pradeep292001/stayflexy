import React from "react"
import { RoomInspection, useInspectionStore } from "@/infrastructure/store/inspection-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { ShieldAlert, ShieldCheck, User, Calendar, Trash2 } from "lucide-react"

interface InspectionCardProps {
  inspection: RoomInspection
}

export default function InspectionCard({ inspection }: InspectionCardProps) {
  const { deleteInspection } = useInspectionStore()

  const isPassed = inspection.status === "passed"

  return (
    <Card className="text-left border bg-white dark:bg-slate-950">
      <CardContent className="p-4 space-y-3">
        {/* Header: Room & Status */}
        <div className="flex justify-between items-center">
          <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
            Room {inspection.roomNumber} Inspection
          </span>
          <span
            className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide flex items-center gap-1 ${
              isPassed
                ? "bg-green-100 text-green-700 dark:bg-green-950/20 dark:text-green-400"
                : "bg-rose-100 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400"
            }`}
          >
            {isPassed ? (
              <>
                <ShieldCheck className="w-3 h-3" />
                Passed
              </>
            ) : (
              <>
                <ShieldAlert className="w-3 h-3" />
                Failed
              </>
            )}
          </span>
        </div>

        {/* Observations Notes */}
        <div className="space-y-1">
          <span className="block text-[8px] font-extrabold uppercase text-slate-400">Supervisor Remarks</span>
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {inspection.notes || "No remarks entered."}
          </p>
        </div>

        {/* Logged Issues (Only if Failed) */}
        {!isPassed && inspection.issuesLogged.length > 0 && (
          <div className="p-2.5 rounded bg-rose-500/5 dark:bg-rose-950/5 border border-rose-100 dark:border-rose-950/50 space-y-1.5">
            <span className="block text-[8px] font-bold uppercase text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" />
              Identified Deficiencies ({inspection.issuesLogged.length})
            </span>
            <ul className="list-disc pl-4 space-y-0.5 text-[10px] text-rose-500/90">
              {inspection.issuesLogged.map((issue, idx) => (
                <li key={idx}>{issue}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Footer Audit */}
        <div className="flex justify-between items-center pt-2 border-t border-slate-50 dark:border-slate-900 text-[10px] text-slate-400">
          <div className="flex items-center gap-1">
            <User className="w-3.5 h-3.5" />
            <span>By: {inspection.inspectorName.split(" ")[0]}</span>
          </div>
          <div className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>{inspection.inspectionDate}</span>
          </div>
          <button
            onClick={() => deleteInspection(inspection.id)}
            className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
            title="Delete log entry"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
