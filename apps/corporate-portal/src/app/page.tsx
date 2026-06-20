"use client"

import React, { useState } from "react"
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@smartflexi/shared-design-system"

export default function CorporatePortal() {
  const [selectedRateCode, setSelectedRateCode] = useState("CORP_DEFAULT")

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <header className="pb-6 mb-8 border-b border-slate-800 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-blue-400">Corporate Portal</h1>
          <p className="text-sm text-slate-400 mt-1">Negotatied B2B Contracts, Employee Travel, and Consolidated Invoicing</p>
        </div>
      </header>

      <main className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 bg-slate-900 border-slate-800 text-slate-100">
          <CardHeader>
            <CardTitle className="text-blue-400">B2B Negotiated Rates</CardTitle>
            <CardDescription className="text-slate-400">Select active contract rate code to book rooms</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                className={`p-4 rounded-lg border cursor-pointer transition-all ${
                  selectedRateCode === "CORP_DEFAULT" ? "border-blue-500 bg-blue-950/20" : "border-slate-800 bg-slate-900/50"
                }`}
                onClick={() => setSelectedRateCode("CORP_DEFAULT")}
              >
                <h3 className="font-bold text-slate-100">Default Corporate Rate</h3>
                <p className="text-sm text-slate-400 mt-1">10% discount off Best Available Rate</p>
                <div className="text-xs text-blue-400 mt-2 font-mono">CODE: CORP_DEFAULT</div>
              </div>

              <div
                className={`p-4 rounded-lg border cursor-pointer transition-all ${
                  selectedRateCode === "CORP_GOLD" ? "border-blue-500 bg-blue-950/20" : "border-slate-800 bg-slate-900/50"
                }`}
                onClick={() => setSelectedRateCode("CORP_GOLD")}
              >
                <h3 className="font-bold text-slate-100">Gold Partner Rate</h3>
                <p className="text-sm text-slate-400 mt-1">20% discount + complimentary breakfast</p>
                <div className="text-xs text-blue-400 mt-2 font-mono">CODE: CORP_GOLD</div>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button onClick={() => alert(`Applied rate code: ${selectedRateCode}`)}>
                Proceed to Booking Panel
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800 text-slate-100">
          <CardHeader>
            <CardTitle className="text-blue-400">Company Invoice Summary</CardTitle>
            <CardDescription className="text-slate-400">Pending monthly statement</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-slate-100">$8,450.00</div>
            <p className="text-sm text-slate-400 mt-4">Due Date: June 30, 2026</p>
            <div className="w-full mt-6">
              <Button variant="outline" className="w-full border-slate-700 text-slate-300 hover:bg-slate-800" onClick={() => alert("Downloading PDF Invoice...")}>
                Download PDF Statement
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
