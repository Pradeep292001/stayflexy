"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import { useInvoiceStore } from "@/infrastructure/store/invoice-store"
import { usePaymentStore } from "@/infrastructure/store/payment-store"
import { useBillingStore } from "@/infrastructure/store/billing-store"
import InvoiceCard from "@/components/billing/InvoiceCard"
import KPICard from "@/components/analytics/KPICard"
import { Card, CardContent, Button } from "@smartflexi/shared-design-system"
import {
  FileText,
  DollarSign,
  TrendingUp,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShoppingCart,
  BookOpen,
  History,
  Settings,
  Scale,
  Activity,
  Layers
} from "lucide-react"

export default function BillingConsolePage() {
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  // Load stores
  const { invoices, handleWSInvoiceEvent } = useInvoiceStore()
  const { payments, handleWSPaymentEvent } = usePaymentStore()
  const { refunds, handleWSRefundEvent } = useBillingStore()

  // Statistics calculation
  const totalInvoiced = invoices.reduce((acc, inv) => acc + inv.total, 0)
  const totalPaid = invoices.filter((inv) => inv.status === "paid").reduce((acc, inv) => acc + inv.total, 0)
  const awaitingPayment = invoices.filter((inv) => inv.status === "pending").reduce((acc, inv) => acc + inv.total, 0)
  const totalRefunds = refunds.filter((ref) => ref.status === "approved").reduce((acc, ref) => acc + ref.amount, 0)

  // Simulation controls
  const triggerMockWSEvent = (type: string) => {
    const randomId = "INV-" + Math.floor(1000 + Math.random() * 9000)
    const randomPayId = "PAY-" + Math.floor(2000 + Math.random() * 8000)
    const randomRefId = "REF-" + Math.floor(7000 + Math.random() * 3000)

    switch (type) {
      case "invoice.created":
        handleWSInvoiceEvent("invoice.created", {
          id: randomId,
          bookingId: "B-" + Math.floor(2000 + Math.random() * 8000),
          guestName: "WS Walk-In Guest",
          guestEmail: "ws-guest@example.com",
          status: "pending",
          items: [{ description: "Spa Massage (WS Addon)", quantity: 1, unitPrice: 85, amount: 85 }],
          subtotal: 85,
          taxRate: 0.15,
          taxAmount: 12.75,
          discountAmount: 0,
          total: 97.75,
          dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        })
        alert(`WebSocket Event Sim: 'invoice.created' triggered for ${randomId}`)
        break

      case "payment.completed":
        handleWSPaymentEvent("payment.completed", {
          id: randomPayId,
          invoiceId: "INV-1002",
          amount: 1970,
          paymentMethod: "card",
          reference: "REF-WS-CARD9911"
        })
        // Also update invoice status
        handleWSInvoiceEvent("invoice.updated", {
          id: "INV-1002",
          status: "paid"
        })
        alert(`WebSocket Event Sim: 'payment.completed' triggered for transaction ${randomPayId}. Invoice INV-1002 updated to paid.`)
        break

      case "refund.completed":
        handleWSRefundEvent("refund.completed", {
          id: randomRefId,
          invoiceId: "INV-1001",
          amount: 40,
          reason: "Double room deposit check-out return."
        })
        alert(`WebSocket Event Sim: 'refund.completed' triggered for ${randomRefId}`)
        break
    }
  }

  const submodules = [
    {
      title: "Invoice Registry",
      desc: "Manage customer invoice files, statuses, and timeline track records.",
      href: `/${locale}/billing/invoices`,
      color: "text-blue-500 bg-blue-500/10",
      icon: FileText
    },
    {
      title: "Point-of-Sale (POS)",
      desc: "Process instant checkout sales, minibar products, and spa tickets.",
      href: `/${locale}/billing/pos`,
      color: "text-emerald-500 bg-emerald-500/10",
      icon: ShoppingCart
    },
    {
      title: "Guest Folios",
      desc: "Check guest folio tabs, add extra charges, and apply adjustments.",
      href: `/${locale}/billing/folios`,
      color: "text-purple-500 bg-purple-500/10",
      icon: BookOpen
    },
    {
      title: "Payments Journal",
      desc: "Verify cash/card transaction reference logs and payment entries.",
      href: `/${locale}/billing/payments`,
      color: "text-indigo-500 bg-indigo-500/10",
      icon: History
    },
    {
      title: "Refund Requests",
      desc: "Manage approvals flow, return requests, and verify refund trails.",
      href: `/${locale}/billing/refunds`,
      color: "text-rose-500 bg-rose-500/10",
      icon: RotateCcw
    },
    {
      title: "Taxes Setup",
      desc: "Set lodging taxes, resort fee configurations, and sales percentages.",
      href: `/${locale}/billing/taxes`,
      color: "text-amber-500 bg-amber-500/10",
      icon: Settings
    },
    {
      title: "Settlements & Reconciliation",
      desc: "Audit daily financial balances, close journals, and verify reconciliations.",
      href: `/${locale}/billing/settlements`,
      color: "text-teal-500 bg-teal-500/10",
      icon: Scale
    },
    {
      title: "Financial Reports",
      desc: "Analyze business metrics, revenue pools, and tax calculation statistics.",
      href: `/${locale}/billing/reports`,
      color: "text-cyan-500 bg-cyan-500/10",
      icon: Layers
    }
  ]

  return (
    <PageContainer
      title="POS & Billing Console"
      description="Process customer transactions, manage room folios, run daily reconciliations, and handle real-time POS invoices."
      action={
        <div className="flex gap-2">
          <Button
            onClick={() => triggerMockWSEvent("invoice.created")}
            className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold dark:bg-slate-100 dark:text-slate-900"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Simulate WS Invoice
          </Button>
          <Button
            onClick={() => triggerMockWSEvent("payment.completed")}
            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Simulate WS Payment
          </Button>
        </div>
      }
    >
      {/* 1. KPIs Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard title="Total Invoiced" value={totalInvoiced} isCurrency icon={FileText} />
        <KPICard title="Total Paid" value={totalPaid} isCurrency icon={DollarSign} />
        <KPICard title="Awaiting Payment" value={awaitingPayment} isCurrency icon={TrendingUp} />
        <KPICard title="Refunds Processed" value={totalRefunds} isCurrency icon={RotateCcw} />
      </div>

      {/* 2. Submodules Menu Grid */}
      <div className="text-left space-y-4 mb-8">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 pl-1">
          Billing Submodules
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {submodules.map((item, index) => {
            const Icon = item.icon
            return (
              <Card key={index} className="hover:shadow-md transition-shadow group border border-slate-200 dark:border-slate-800">
                <CardContent className="p-4 flex flex-col justify-between h-36">
                  <div className="space-y-1.5">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${item.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">{item.title}</h4>
                    <p className="text-[10px] text-slate-450 leading-relaxed">{item.desc}</p>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <Link
                      href={item.href}
                      className="text-[9px] font-black uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1 hover:underline"
                    >
                      Open Submodule
                      <ArrowRight className="w-2.5 h-2.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* 3. Recent Invoices Overview */}
      <div className="text-left space-y-4">
        <div className="flex justify-between items-baseline">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 pl-1">
            Recent Invoices Registry
          </h3>
          <Link
            href={`/${locale}/billing/invoices`}
            className="text-[10px] font-bold text-blue-500 hover:underline flex items-center gap-1"
          >
            All Invoices
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {invoices.slice(0, 3).map((inv) => (
            <InvoiceCard key={inv.id} invoice={inv} />
          ))}
        </div>
      </div>
    </PageContainer>
  )
}
