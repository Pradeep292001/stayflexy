"use client"

import React from "react"

interface BookingSummaryProps {
  baseRate: number
  checkIn: string
  checkOut: string
  addOnsCost?: number
  discountCost?: number
}

export default function BookingSummary({
  baseRate,
  checkIn,
  checkOut,
  addOnsCost = 0,
  discountCost = 0
}: BookingSummaryProps) {
  
  // Calculate nights count
  const getNightsCount = () => {
    if (!checkIn || !checkOut) return 1
    const start = new Date(checkIn)
    const end = new Date(checkOut)
    const diffTime = Math.abs(end.getTime() - start.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays || 1
  }

  const nights = getNightsCount()
  const baseSubtotal = baseRate * nights
  const taxRate = 0.18 // 18% GST standard
  const taxCost = Math.round((baseSubtotal + addOnsCost - discountCost) * taxRate * 100) / 100
  const finalTotal = Math.max(0, Math.round((baseSubtotal + addOnsCost + taxCost - discountCost) * 100) / 100)

  return (
    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 text-xs text-left space-y-2">
      <span className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-2.5">
        Pricing & Billings Summary
      </span>
      <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
        <span>Base Room Rate ({nights} nights)</span>
        <span>${baseRate} × {nights} = ${baseSubtotal}</span>
      </div>
      {addOnsCost > 0 && (
        <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
          <span>Add-on Services</span>
          <span>+${addOnsCost}</span>
        </div>
      )}
      {discountCost > 0 && (
        <div className="flex justify-between items-center text-red-600 dark:text-red-400 font-semibold">
          <span>Discounts Applied</span>
          <span>-${discountCost}</span>
        </div>
      )}
      <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
        <span>Taxes & Levies (18% GST)</span>
        <span>+${taxCost}</span>
      </div>
      <div className="flex justify-between items-center text-sm font-extrabold text-slate-800 dark:text-slate-100 border-t border-slate-200 dark:border-slate-800/80 pt-2.5 mt-2">
        <span>Final Total Price</span>
        <span>${finalTotal}</span>
      </div>
    </div>
  )
}
