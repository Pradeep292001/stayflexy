"use client"

import React, { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import PageContainer from "@/components/PageContainer"
import ExportModal from "@/components/analytics/ExportModal"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from "@smartflexi/shared-design-system"
import { Download, FileText, ChevronLeft, ShieldCheck } from "lucide-react"

export default function AnalyticsExportsPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const [isExportOpen, setIsExportOpen] = useState(false)

  return (
    <PageContainer
      title="Reports Export Center"
      description="Download business datasets, compile revenue ledgers, and export occupancy analytics logs."
      action={
        <Button
          onClick={() => router.push(`/${locale}/analytics`)}
          variant="outline"
          className="text-xs font-semibold"
        >
          <ChevronLeft className="w-3.5 h-3.5 mr-1" />
          Back to Dashboard
        </Button>
      }
    >
      <div className="max-w-xl mx-auto w-full text-left">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-1.5">
              <Download className="w-4.5 h-4.5 text-blue-500" />
              Download Center
            </CardTitle>
            <CardDescription className="text-xs">
              Generate offline audit files. Supported formats: CSV, XLSX, and PDF.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-slate-500 leading-relaxed">
              Export comprehensive files containing daily check-in histories, RevPAR dynamics, AI rules logs, and OTA channel contribution data. All exports are dynamically signed and prepared for auditor reviews.
            </p>

            <div className="p-3 bg-slate-50 dark:bg-slate-900 border rounded-lg flex items-center gap-3">
              <div className="p-2 rounded bg-green-500/10 text-green-600">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <span className="block text-[10px] font-bold text-slate-700 dark:text-slate-200">System Exports Cleared</span>
                <span className="block text-[9px] text-slate-400">All data streams synchronized. Reports ready.</span>
              </div>
            </div>

            <Button
              onClick={() => setIsExportOpen(true)}
              className="w-full text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white py-2.5"
            >
              Configure and Download Report
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Export Modal component */}
      <ExportModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />
    </PageContainer>
  )
}
