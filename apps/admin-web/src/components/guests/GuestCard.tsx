import React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Guest } from "@/infrastructure/store/guest-store"
import TagBadge from "./TagBadge"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { User, Mail, Phone, ExternalLink } from "lucide-react"

interface GuestCardProps {
  guest: Guest
}

export default function GuestCard({ guest }: GuestCardProps) {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4 flex flex-col justify-between h-full text-left space-y-3">
        <div className="space-y-2">
          {/* Header */}
          <div className="flex justify-between items-start">
            <div>
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <User className="w-4 h-4 text-blue-500" />
                {guest.name}
              </h4>
              <span className="text-[9px] font-extrabold uppercase tracking-wide text-slate-400">
                Tier: {guest.loyaltyTier}
              </span>
            </div>
            
            {guest.isVip && (
              <span className="px-1.5 py-0.5 rounded bg-red-500/10 text-red-500 font-extrabold text-[8px] uppercase tracking-wide border border-red-500/10">
                VIP
              </span>
            )}
          </div>

          {/* Contact Details */}
          <div className="space-y-1 text-[10px] font-medium text-slate-400">
            <div className="flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span className="truncate">{guest.email}</span>
            </div>
            <div className="flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span>{guest.phone}</span>
            </div>
          </div>

          {/* Tags */}
          {guest.tags && guest.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {guest.tags.map(tag => (
                <TagBadge key={tag} tag={tag} />
              ))}
            </div>
          )}
        </div>

        {/* View Profile */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex justify-end">
          <Link
            href={`/${locale}/guests/${guest.id}`}
            className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-blue-600 hover:text-blue-700"
          >
            Open CRM Profile
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
