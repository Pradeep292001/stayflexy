import React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Invoice } from "@/infrastructure/store/invoice-store"
import { Card, CardContent } from "@smartflexi/shared-design-system"
import { ArrowRight, FileText, Calendar } from "lucide-react"
import StatusBadge from "./StatusBadge"

interface InvoiceCardProps {
  invoice: Invoice
}

export default function InvoiceCard({ invoice }: InvoiceCardProps) {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  return (
    <Card className="hover:shadow-md transition-shadow text-left bg-white dark:bg-slate-950 border border-slate-250 dark:border-slate-800">
      <CardContent className="p-4 space-y-3.5">
        {/* Header: ID & Status */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
            <FileText className="w-3.5 h-3.5 text-blue-500" />
            {invoice.id}
          </div>
          <StatusBadge status={invoice.status} />
        </div>

        {/* Guest Details */}
        <div className="space-y-0.5">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">{invoice.guestName}</h4>
          <span className="text-[10px] text-slate-400">{invoice.guestEmail}</span>
        </div>

        {/* Due Date & Total */}
        <div className="flex justify-between items-end pt-2 border-t border-slate-50 dark:border-slate-900">
          <div className="space-y-0.5 text-[9px] text-slate-400">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Due: {invoice.dueDate.split(" ")[0]}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[8px] font-bold uppercase tracking-wider text-slate-400">Total Sum</span>
            <span className="text-sm font-black text-slate-850 dark:text-slate-100">
              ${invoice.total.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Actions */}
        <Link
          href={`/${locale}/billing/invoices/${invoice.id}`}
          className="w-full flex items-center justify-center gap-1 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 text-[9px] font-extrabold uppercase transition-colors"
        >
          View Billing Invoice
          <ArrowRight className="w-3 h-3" />
        </Link>
      </CardContent>
    </Card>
  )
}
