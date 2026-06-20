import React, { useState } from "react"
import { Button } from "@smartflexi/shared-design-system"
import { Ban, X } from "lucide-react"

interface BlockRoomModalProps {
  isOpen: boolean
  roomId: string | null
  roomNumber: string | null
  onClose: () => void
  onConfirm: (reason: string, untilDate: string) => void
}

export default function BlockRoomModal({
  isOpen,
  roomId,
  roomNumber,
  onClose,
  onConfirm
}: BlockRoomModalProps) {
  const [reason, setReason] = useState("Maintenance Work")
  const [untilDate, setUntilDate] = useState(
    new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0]
  )

  if (!isOpen || !roomId) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason || !untilDate) return
    onConfirm(reason, untilDate)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-lg overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="flex justify-between items-center px-4 py-3 border-b border-slate-100 dark:border-slate-900 bg-slate-50 dark:bg-slate-900/30">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Ban className="w-3.5 h-3.5 text-red-500" />
            Block Room {roomNumber}
          </span>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 focus:outline-none"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4 text-left">
          {/* Reason */}
          <div>
            <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">
              Blockout Reason
            </label>
            <select
              className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              <option value="Maintenance Work">Maintenance Work</option>
              <option value="Deep Cleaning">Deep Cleaning</option>
              <option value="Owner Stay">Owner Stay</option>
              <option value="VIP Allocation">VIP Allocation</option>
              <option value="Other / Out of Order">Other / Out of Order</option>
            </select>
          </div>

          {/* Until Date */}
          <div>
            <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase">
              Block Until Date
            </label>
            <input
              type="date"
              required
              className="w-full mt-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus:outline-none"
              value={untilDate}
              onChange={(e) => setUntilDate(e.target.value)}
            />
          </div>

          {/* Operations footer */}
          <div className="flex gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              className="w-1/2 text-xs"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="w-1/2 text-xs bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              Block Unit
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
