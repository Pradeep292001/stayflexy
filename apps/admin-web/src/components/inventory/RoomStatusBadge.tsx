import React from "react"
import { RoomStatus } from "@/infrastructure/store/room-store"

interface RoomStatusBadgeProps {
  status: RoomStatus
}

export default function RoomStatusBadge({ status }: RoomStatusBadgeProps) {
  const configs: Record<RoomStatus, { label: string; style: string }> = {
    available: {
      label: "Available",
      style: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
    },
    occupied: {
      label: "Occupied",
      style: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
    },
    dirty: {
      label: "Dirty",
      style: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
    },
    cleaning: {
      label: "Cleaning",
      style: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 animate-pulse"
    },
    maintenance: {
      label: "Maintenance",
      style: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20"
    },
    blocked: {
      label: "Blocked",
      style: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20"
    }
  }

  const current = configs[status] || { label: status, style: "bg-slate-500/10 text-slate-600 border-slate-500/20" }

  return (
    <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full border ${current.style}`}>
      {current.label}
    </span>
  )
}
