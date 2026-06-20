"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import { Card, CardHeader, CardTitle, CardContent } from "@smartflexi/shared-design-system"
import { FileText, ChevronRight, BookOpen, Key, Info } from "lucide-react"

export default function ApiDocumentationPage() {
  const [selectedEndpoint, setSelectedEndpoint] = useState("/v1/bookings")

  const endpoints = [
    {
      path: "/v1/bookings",
      method: "GET",
      desc: "List all room reservations matching filter query parameters.",
      params: [
        { name: "limit", type: "integer", desc: "Number of records to return." },
        { name: "status", type: "string", desc: "Filter by status: confirmed, checked_in." }
      ],
      response: "[\n  {\n    \"id\": \"B-1001\",\n    \"guestName\": \"Alice Smith\",\n    \"status\": \"confirmed\"\n  }\n]"
    },
    {
      path: "/v1/bookings",
      method: "POST",
      desc: "Create a new PMS room booking record.",
      params: [
        { name: "guestName", type: "string (Required)", desc: "Full name of primary guest." },
        { name: "roomTypeId", type: "string (Required)", desc: "Target room type code." }
      ],
      response: "{\n  \"id\": \"B-9988\",\n  \"status\": \"confirmed\",\n  \"message\": \"Booking created successfully.\"\n}"
    },
    {
      path: "/v1/folios/[bookingId]/charges",
      method: "POST",
      desc: "Append a custom charge or addon to a guest room folio ledger.",
      params: [
        { name: "description", type: "string (Required)", desc: "F&B, Spa, or rate adjustment." },
        { name: "amount", type: "number (Required)", desc: "Price value." }
      ],
      response: "{\n  \"id\": \"FC-901\",\n  \"status\": \"posted\",\n  \"balance\": 340\n}"
    }
  ]

  const currentDoc = endpoints.find((e) => e.path === selectedEndpoint || (e.path + e.method) === selectedEndpoint) || endpoints[0]

  return (
    <PageContainer
      title="API Reference Docs"
      description="Explore HTTP REST paths, parameter contracts, schemas, and payload examples for open integrations."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start text-left">
        {/* Left Column: Endpoints Index */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-850 flex items-center gap-1.5">
              <BookOpen className="w-4.5 h-4.5 text-blue-500" />
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-250">
                REST Endpoints
              </h3>
            </div>

            <div className="divide-y divide-slate-150 dark:divide-slate-850 text-xs">
              {endpoints.map((ep, idx) => (
                <div
                  key={idx}
                  onClick={() => setSelectedEndpoint(ep.path + ep.method)}
                  className={`p-3.5 flex items-center gap-3 cursor-pointer hover:bg-slate-50/20 dark:hover:bg-slate-900/10 transition-colors ${
                    (currentDoc.path + currentDoc.method) === (ep.path + ep.method) ? "bg-slate-50 dark:bg-slate-900/40 border-l-4 border-l-blue-500 pl-2.5" : ""
                  }`}
                >
                  <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase border ${
                    ep.method === "GET"
                      ? "bg-blue-50/50 text-blue-600 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400"
                      : "bg-emerald-55/10 text-emerald-600 border-emerald-250 dark:bg-emerald-950/20"
                  }`}>
                    {ep.method}
                  </span>
                  <span className="font-mono text-slate-650 dark:text-slate-350 truncate">{ep.path}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Endpoint Schema Details */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-808">
            <CardContent className="p-6 space-y-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase border ${
                    currentDoc.method === "GET"
                      ? "bg-blue-50/50 text-blue-600 border-blue-200"
                      : "bg-emerald-55/10 text-emerald-600 border-emerald-250"
                  }`}>
                    {currentDoc.method}
                  </span>
                  <h3 className="text-sm font-mono font-bold text-slate-800 dark:text-slate-250">{currentDoc.path}</h3>
                </div>
                <p className="text-xs text-slate-500">{currentDoc.desc}</p>
              </div>

              {/* Params list */}
              {currentDoc.params && currentDoc.params.length > 0 && (
                <div className="space-y-2.5">
                  <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Query Parameters</span>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-900 border-b text-[9px] font-bold uppercase text-slate-400">
                          <th className="py-2 px-3">Param</th>
                          <th className="py-2 px-3">Type</th>
                          <th className="py-2 px-3">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                        {currentDoc.params.map((p, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 px-3 font-mono font-bold text-slate-800 dark:text-slate-200">{p.name}</td>
                            <td className="py-2.5 px-3 font-mono text-slate-450">{p.type}</td>
                            <td className="py-2.5 px-3 text-slate-500">{p.desc}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Response example */}
              <div className="space-y-1.5">
                <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Response JSON Body</span>
                <pre className="p-4 rounded-xl bg-slate-900 text-[10px] text-slate-200 font-mono border overflow-x-auto">
                  <code>{currentDoc.response}</code>
                </pre>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
