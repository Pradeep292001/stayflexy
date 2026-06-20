"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import ApiKeyTable from "@/components/developer/ApiKeyTable"
import { AlertCircle } from "lucide-react"

export default function ApiKeysManagementPortalPage() {
  return (
    <PageContainer
      title="API Credentials"
      description="Manage API access keys, rotate credentials tokens, configure granular role scopes, and inspect check logs."
    >
      <div className="space-y-6">
        {/* Security Warning Banner */}
        <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 flex items-start gap-3 text-left text-xs">
          <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1 text-slate-700 dark:text-slate-350 font-medium">
            <h4 className="font-bold">Credential Security Notice</h4>
            <p className="leading-relaxed text-[11px] text-slate-500">
              API key tokens grant full programmatic access to guest folios, bookings registers, and pricing matrices. Never commit keys to public git repositories or client-side code.
            </p>
          </div>
        </div>

        {/* Api Key Table */}
        <ApiKeyTable />
      </div>
    </PageContainer>
  )
}
