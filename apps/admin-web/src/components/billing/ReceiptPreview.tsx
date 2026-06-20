"use client"

import React from "react"
import { Invoice } from "@/infrastructure/store/invoice-store"
import { Card, CardContent, Button } from "@smartflexi/shared-design-system"
import { Printer, Mail, Download, Landmark, FileCheck } from "lucide-react"

interface ReceiptPreviewProps {
  invoice: Invoice
}

export default function ReceiptPreview({ invoice }: ReceiptPreviewProps) {
  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print()
    }
  }

  const handleEmail = () => {
    alert(`Receipt sent to: ${invoice.guestEmail}`)
  }

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
          <FileCheck className="w-4 h-4 text-emerald-500" />
          Receipt Template Options
        </span>
        <div className="flex gap-2">
          <Button
            onClick={handlePrint}
            className="bg-slate-100 hover:bg-slate-250 text-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 text-[10px] font-bold flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Receipt
          </Button>
          <Button
            onClick={handleEmail}
            className="bg-slate-100 hover:bg-slate-250 text-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 text-[10px] font-bold flex items-center gap-1"
          >
            <Mail className="w-3.5 h-3.5" />
            Email Guest
          </Button>
          <Button
            onClick={() => alert("PDF report generated successfully.")}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Printable Receipt Paper */}
      <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 p-6 md:p-8 max-w-xl mx-auto shadow-md text-left print:shadow-none print:border-0 print:p-0">
        <CardContent className="p-0 space-y-6">
          {/* Brand & Address */}
          <div className="flex justify-between items-start border-b border-dashed border-slate-200 dark:border-slate-850 pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white">
                <Landmark className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <span className="text-sm font-black uppercase tracking-wider">Smartflexi Hotels Group</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                100 Lodging Parkway, Suite 500<br />
                San Francisco, CA 94103<br />
                support@smartflexi.corp | (800) 555-FLXI
              </p>
            </div>
            <div className="text-right space-y-1">
              <span className="inline-block px-2 py-0.5 rounded bg-emerald-55/10 text-emerald-600 border border-emerald-200 text-[8px] font-extrabold uppercase tracking-wide">
                Official Receipt
              </span>
              <h3 className="text-xs font-mono font-bold text-slate-700 dark:text-slate-350">{invoice.id}</h3>
              <p className="text-[9px] text-slate-400">Date: {invoice.createdDate}</p>
            </div>
          </div>

          {/* Guest / Bill To */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="block text-[8px] font-extrabold uppercase text-slate-400 tracking-wider mb-1">Billed To</span>
              <div className="font-bold text-slate-800 dark:text-slate-200">{invoice.guestName}</div>
              <div className="text-[10px] text-slate-400">{invoice.guestEmail}</div>
            </div>
            <div className="text-right">
              <span className="block text-[8px] font-extrabold uppercase text-slate-400 tracking-wider mb-1">Booking Info</span>
              <div className="font-bold text-slate-800 dark:text-slate-200">Ref: {invoice.bookingId}</div>
              <div className="text-[10px] text-slate-400">Due: {invoice.dueDate}</div>
            </div>
          </div>

          {/* Receipt Items */}
          <div className="space-y-2">
            <span className="block text-[8px] font-extrabold uppercase text-slate-400 tracking-wider mb-1">Itemized Charges</span>
            <div className="border-t border-b border-dashed border-slate-200 dark:border-slate-850 py-2.5">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-[9px] font-bold uppercase text-slate-400 text-left">
                    <th className="pb-1.5">Description</th>
                    <th className="pb-1.5 text-center">Qty</th>
                    <th className="pb-1.5 text-right">Unit Price</th>
                    <th className="pb-1.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-slate-700 dark:text-slate-300">
                  {invoice.items.map((item, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="py-2 text-[11px] font-medium max-w-[200px]">{item.description}</td>
                      <td className="py-2 text-center text-slate-500">{item.quantity}</td>
                      <td className="py-2 text-right text-slate-500">${item.unitPrice.toLocaleString()}</td>
                      <td className="py-2 text-right font-bold text-slate-800 dark:text-slate-200">
                        ${item.amount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals Breakdown */}
          <div className="flex justify-end">
            <div className="w-full sm:max-w-xs text-xs space-y-1.5 text-slate-500">
              <div className="flex justify-between">
                <span>Subtotal Sum</span>
                <span className="text-slate-800 dark:text-slate-200">${invoice.subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Lodging Taxes ({Math.round(invoice.taxRate * 100)}%)</span>
                <span className="text-slate-800 dark:text-slate-200">${invoice.taxAmount.toLocaleString()}</span>
              </div>
              {invoice.discountAmount > 0 && (
                <div className="flex justify-between text-rose-500 font-bold">
                  <span>Loyalty Deduct / Discount</span>
                  <span>-${invoice.discountAmount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2 border-t border-dashed border-slate-200 dark:border-slate-850">
                <span className="font-extrabold uppercase text-slate-800 dark:text-slate-100">Paid Total</span>
                <span className="text-base font-black text-blue-600 dark:text-blue-400">
                  ${invoice.total.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Footer Note */}
          <div className="text-center pt-5 border-t border-dashed border-slate-150 dark:border-slate-850">
            <span className="block text-[8px] font-black uppercase tracking-wider text-slate-400 mb-1">
              Thank You for Staying with Us
            </span>
            <p className="text-[9px] text-slate-400 italic">
              All room rates are subject to local tourism and occupancy guidelines. Check-out time is 11:00 AM.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
