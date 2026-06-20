import React from "react"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { ArrowUpRight, ArrowDownRight, TrendingUp, DollarSign } from "lucide-react"

interface KPICardProps {
  title: string
  value: string | number
  change?: number // Percentage change, e.g. +4.2 or -2.1
  isCurrency?: boolean
  icon?: React.ComponentType<{ className?: string }>
}

export default function KPICard({ title, value, change, isCurrency, icon: Icon }: KPICardProps) {
  const isPositive = change !== undefined && change >= 0

  return (
    <Card className="bg-white dark:bg-slate-950 border text-left shadow-sm">
      <CardContent className="p-4 flex justify-between items-start">
        <div className="space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-450 dark:text-slate-500">
            {title}
          </span>
          <div className="flex items-baseline gap-2">
            <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight">
              {isCurrency && typeof value === "number" ? `$${value.toLocaleString()}` : value}
            </h3>
            {change !== undefined && (
              <span
                className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${
                  isPositive ? "text-green-600 dark:text-green-400" : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                {isPositive ? "+" : ""}{change}%
              </span>
            )}
          </div>
        </div>

        {Icon && (
          <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Icon className="w-5 h-5" />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
