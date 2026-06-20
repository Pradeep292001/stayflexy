"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import WebhookTable from "@/components/developer/WebhookTable"
import { Card, CardHeader, CardTitle, CardContent } from "@smartflexi/shared-design-system"
import { Globe, ShieldCheck, RefreshCw } from "lucide-react"

export default function WebhooksPortalPage() {
  return (
    <PageContainer
      title="Webhooks subscriptions"
      description="Configure target POST destination URLs, subscribe to PMS database event changes, and verify delivery logs."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start text-left">
        {/* Left Column: Webhook list endpoints */}
        <div className="lg:col-span-2 space-y-6">
          <WebhookTable />
        </div>

        {/* Right Column: Signature Verification Guide */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808">
            <CardHeader className="p-5 pb-0">
              <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-250 flex items-center gap-1.5">
                <ShieldCheck className="w-4.5 h-4.5 text-blue-500" />
                Sign Verification Guide
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4 text-xs font-medium">
              <p className="text-slate-500 leading-relaxed text-[11px]">
                Verify incoming webhook headers in your backend app to confirm payload authenticity.
              </p>
              
              <div className="p-3.5 rounded bg-slate-900 text-[10px] text-slate-100 font-mono leading-relaxed space-y-1 border">
                <div># Signature Header Key:</div>
                <div className="text-emerald-400">X-Smartflexi-Signature</div>
                <div className="pt-2 text-slate-450">HMAC-SHA256 hash using the secret signature key.</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
