import React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Room } from "@/infrastructure/store/room-store"
import { useInventoryStore } from "@/infrastructure/store/inventory-store"
import RoomStatusBadge from "./RoomStatusBadge"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { Bed, Info, Hammer, Ban } from "lucide-react"

interface RoomCardProps {
  room: Room
}

export default function RoomCard({ room }: RoomCardProps) {
  const params = useParams()
  const locale = (params?.locale as string) || "en"
  const { roomTypes } = useInventoryStore()
  
  const roomType = roomTypes.find((t) => t.id === room.roomTypeId)

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4 flex flex-col justify-between h-full text-left">
        <div className="space-y-2">
          {/* Top Info */}
          <div className="flex justify-between items-center">
            <span className="text-lg font-black text-slate-800 dark:text-slate-100">
              Room {room.number}
            </span>
            <RoomStatusBadge status={room.status} />
          </div>

          {/* Type info */}
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Bed className="w-3.5 h-3.5 text-blue-500" />
            {roomType ? roomType.name : room.roomTypeId}
          </div>

          {/* Blocked info */}
          {room.status === "blocked" && room.blockedReason && (
            <div className="p-2 rounded bg-slate-50 dark:bg-slate-900 border text-[10px] text-slate-500 flex items-start gap-1">
              <Ban className="w-3 h-3 text-red-500 mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-bold">Blocked:</span> {room.blockedReason}
                {room.blockedUntil && ` until ${room.blockedUntil}`}
              </div>
            </div>
          )}

          {/* Maintenance info */}
          {room.status === "maintenance" && room.notes && (
            <div className="p-2 rounded bg-red-50/20 border border-red-500/10 text-[10px] text-red-500 flex items-start gap-1">
              <Hammer className="w-3 h-3 mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-bold">Issues:</span> {room.notes}
              </div>
            </div>
          )}
        </div>

        {/* Action Link */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 mt-3 flex justify-end">
          <Link
            href={`/${locale}/inventory/rooms/${room.id}`}
            className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-blue-600 hover:text-blue-700"
          >
            <Info className="w-3 h-3" />
            Room Profile
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
