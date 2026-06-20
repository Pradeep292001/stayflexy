import React from "react"
import { useLoyaltyStore } from "@/infrastructure/store/loyalty-store"
import { Award, Zap, Coins } from "lucide-react"

interface LoyaltyCardProps {
  guestId: string
  tier: "GOLD" | "SILVER" | "BRONZE" | "NONE"
}

export default function LoyaltyCard({ guestId, tier }: LoyaltyCardProps) {
  const { balances } = useLoyaltyStore()
  
  const balance = balances.find((b) => b.guestId === guestId)
  const points = balance ? balance.pointsBalance : 0

  const tierStyles = {
    GOLD: "from-amber-400 via-yellow-500 to-amber-600 text-white shadow-amber-500/20",
    SILVER: "from-slate-300 via-slate-400 to-slate-500 text-white shadow-slate-500/20",
    BRONZE: "from-orange-400 via-amber-700 to-orange-800 text-white shadow-amber-800/20",
    NONE: "from-slate-800 to-slate-900 text-slate-400 border border-slate-700 shadow-none"
  }

  const currentStyle = tierStyles[tier] || tierStyles.NONE

  return (
    <div className={`p-5 rounded-2xl bg-gradient-to-br ${currentStyle} shadow-lg text-left relative overflow-hidden flex flex-col justify-between h-40`}>
      {/* Background patterns */}
      <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-x-4 translate-y-4">
        <Award className="w-48 h-48" />
      </div>

      <div className="flex justify-between items-start">
        <div className="space-y-0.5">
          <span className="block text-[8px] font-extrabold tracking-widest uppercase opacity-75">
            Loyalty Club Card
          </span>
          <h4 className="text-sm font-black tracking-wider uppercase">{tier} MEMBER</h4>
        </div>
        <Award className="w-7 h-7 opacity-90" />
      </div>

      <div className="space-y-1 z-10">
        <span className="text-[9px] font-bold uppercase tracking-wider opacity-75 flex items-center gap-1">
          <Coins className="w-3.5 h-3.5" />
          Active Rewards Points
        </span>
        <div className="text-3xl font-black tracking-tight">{points} PTS</div>
      </div>

      <div className="flex justify-between items-center text-[8px] font-bold uppercase tracking-wide opacity-75 z-10 pt-2 border-t border-white/10">
        <span>Guest ID: {guestId}</span>
        <div className="flex items-center gap-0.5">
          <Zap className="w-3 h-3 fill-current" />
          Smartflexi Elite
        </div>
      </div>
    </div>
  )
}
