"use client"

import React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useInvoiceStore } from "@/infrastructure/store/invoice-store"
import ReceiptPreview from "@/components/billing/ReceiptPreview"
import PaymentTimeline from "@/components/billing/PaymentTimeline"
import { ArrowLeft, AlertTriangle } from "lucide-react"

export default function InvoiceDetailsPage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"
  const invoiceId = params?.invoiceId as string

  const { invoices } = useInvoiceStore()
  const invoice = invoices.find((inv) => inv.id === invoiceId)

  if (!invoice) {
    return (
      <PageContainer
        title="Invoice Details Error"
        description="The requested billing invoice could not be located in the local storage registry."
      >
        <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-950 border rounded-xl text-center space-y-4 max-w-md mx-auto">
          <AlertTriangle className="w-12 h-12 text-rose-500" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Invoice Record Not Found</h3>
          <p className="text-xs text-slate-450">
            The invoice reference ID <span className="font-mono font-bold">{invoiceId}</span> might have been removed or sync states failed.
          </p>
          <Link
            href={`/${locale}/billing/invoices`}
            className="flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-450 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Invoices Registry
          </Link>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer
      title={`Invoice Summary: ${invoice.id}`}
      description={`Inspect billing transaction breakdowns, timeline track, and receipt previews for ${invoice.guestName}.`}
    >
      <div className="space-y-4">
        {/* Back Link */}
        <div className="text-left">
          <Link
            href={`/${locale}/billing/invoices`}
            className="inline-flex items-center gap-1 text-[10px] uppercase font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-350 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Invoice Registry
          </Link>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Timeline & Metadata (Right side visually, fits nicely as col-span-1) */}
          <div className="lg:col-span-1 space-y-6">
            <PaymentTimeline invoice={invoice} />

            <div className="bg-white dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4 text-left">
              <h4 className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Account Routing</h4>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-450">Payment Status:</span>
                  <span className={`font-bold capitalize ${invoice.status === "paid" ? "text-emerald-500" : "text-amber-500"}`}>
                    {invoice.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-450">Booking Reference:</span>
                  <span className="font-mono">{invoice.bookingId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-450">Settlement Rules:</span>
                  <span className="text-slate-800 dark:text-slate-200">Standard lodging rate, 15% city lodging tax.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Receipt Preview (Left side visually, col-span-2) */}
          <div className="lg:col-span-2">
            <ReceiptPreview invoice={invoice} />
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
