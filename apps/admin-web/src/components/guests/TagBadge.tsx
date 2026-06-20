import React from "react"

interface TagBadgeProps {
  tag: string
}

export default function TagBadge({ tag }: TagBadgeProps) {
  const normalized = tag.toUpperCase()
  
  const tagStyles: Record<string, string> = {
    VIP: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    REGULAR: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    CEO: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
    "HIGH SPENDER": "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    REPORTER: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
  }

  const style = tagStyles[normalized] || "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20"

  return (
    <span className={`px-2 py-0.5 text-[9px] font-extrabold uppercase rounded border ${style}`}>
      {tag}
    </span>
  )
}
