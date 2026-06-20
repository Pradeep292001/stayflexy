import React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@smartflexi/shared-design-system"
import { Heart, MessageSquare } from "lucide-react"

interface PreferenceCardProps {
  preferences: string[]
  notes: string
}

export default function PreferenceCard({ preferences, notes }: PreferenceCardProps) {
  return (
    <div className="space-y-4 text-left">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Heart className="w-4 h-4 text-rose-500" />
            Guest Preferences & Comforts
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {preferences.length === 0 ? (
            <p className="text-xs text-slate-400">No preference parameters logged.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {preferences.map((p) => (
                <span
                  key={p}
                  className="px-2.5 py-1 rounded-md bg-rose-500/5 border border-rose-500/10 text-xs font-bold text-rose-600 dark:text-rose-400"
                >
                  {p}
                </span>
              ))}
            </div>
          )}

          {/* CRM Internal notes */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <h5 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase flex items-center gap-1 mb-1">
              <MessageSquare className="w-3.5 h-3.5 text-blue-500" />
              Internal Notes & Observations
            </h5>
            <p className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border text-xs text-slate-500 leading-relaxed font-medium">
              {notes || "No operational observations recorded for this guest profile."}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
