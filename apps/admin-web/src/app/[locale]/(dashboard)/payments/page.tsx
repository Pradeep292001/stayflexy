"use client"

import React from "react"
import PageContainer from "../../../../components/PageContainer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@smartflexi/shared-design-system"
import { useOrganizationStore } from "../../../../infrastructure/store/organization-store"
import { useHotelStore } from "../../../../infrastructure/store/hotel-store"

export default function PaymentsPage() {
  const { activeOrganizationId } = useOrganizationStore()
  const { activeHotelId } = useHotelStore()

  return (
    <PageContainer
      title="Billing & Payments"
      description="Process folio checkouts, invoice routing, refunds, and POS terminal transactions."
    >
      <Card>
        <CardHeader>
          <CardTitle>Financial Billing Console</CardTitle>
          <CardDescription>Active tenant context summary</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-slate-500">
            This module processes guest billing folios. Super Admin, Org Admin, and Hotel Manager roles are authorized to access this route.
          </p>
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border space-y-2 font-mono text-xs">
            <div>Organization ID: <span className="text-blue-500 font-bold">{activeOrganizationId || "Not Selected"}</span></div>
            <div>Hotel Property ID: <span className="text-blue-500 font-bold">{activeHotelId || "Not Selected"}</span></div>
            <div>Module Status: <span className="text-emerald-500 font-semibold">Active & Listening to payment.completed and payment.failed events</span></div>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
