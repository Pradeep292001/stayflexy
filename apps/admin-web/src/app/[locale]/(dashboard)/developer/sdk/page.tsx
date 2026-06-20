"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import { Card, CardHeader, CardTitle, CardContent } from "@smartflexi/shared-design-system"
import { FileCode, Download, Terminal, TerminalSquare } from "lucide-react"

export default function SDKPackagesPage() {
  const sdks = [
    {
      lang: "Node.js / TypeScript",
      package: "@smartflexi/sdk-node",
      command: "npm install @smartflexi/sdk-node",
      example: "import { SmartflexiClient } from '@smartflexi/sdk-node';\nconst sf = new SmartflexiClient({ apiKey: 'sk_live_...' });\nconst bookings = await sf.bookings.list();",
      color: "border-blue-250 bg-blue-500/5 text-blue-600 dark:text-blue-400"
    },
    {
      lang: "Python SDK",
      package: "smartflexi-python",
      command: "pip install smartflexi-python",
      example: "from smartflexi import SmartflexiClient\nsf = SmartflexiClient(api_key='sk_live_...')\nbookings = sf.bookings.list()",
      color: "border-emerald-250 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400"
    },
    {
      lang: "Go SDK",
      package: "github.com/smartflexi/sdk-go",
      command: "go get github.com/smartflexi/sdk-go",
      example: "import \"github.com/smartflexi/sdk-go\"\nsf := smartflexi.NewClient(\"sk_live_...\")\nbookings, _ := sf.Bookings.List()",
      color: "border-purple-250 bg-purple-500/5 text-purple-600 dark:text-purple-400"
    }
  ]

  return (
    <PageContainer
      title="Developer SDKs"
      description="Download official Smartflexi API library packages to integrate room automation and ledger billing directly into your stack."
    >
      <div className="space-y-6 text-left">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {sdks.map((sdk, idx) => (
            <Card key={idx} className="hover:shadow-md transition-shadow border border-slate-200 dark:border-slate-808 flex flex-col justify-between h-[360px] group">
              <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-200">{sdk.lang}</span>
                    <FileCode className="w-5 h-5 text-slate-350 dark:text-slate-655" />
                  </div>

                  {/* Install command */}
                  <div className="relative">
                    <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider mb-1">Install Command</span>
                    <div className="p-2.5 rounded bg-slate-900 text-[10px] text-slate-100 font-mono border flex items-center justify-between">
                      <code>{sdk.command}</code>
                    </div>
                  </div>

                  {/* Code example */}
                  <div className="space-y-1">
                    <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Example Usage</span>
                    <pre className="p-2.5 rounded bg-slate-950 text-[9px] text-slate-350 font-mono border overflow-x-auto h-28 leading-normal">
                      <code>{sdk.example}</code>
                    </pre>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => alert(`${sdk.lang} SDK package downloaded.`)}
                    className="text-[9px] font-black uppercase text-blue-600 dark:text-blue-450 flex items-center gap-1 hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Package
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </PageContainer>
  )
}
