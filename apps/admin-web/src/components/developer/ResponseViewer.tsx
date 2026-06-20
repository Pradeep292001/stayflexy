"use client"

import React from "react"
import { usePlaygroundStore } from "@/infrastructure/store/playground-store"
import { Terminal, Cpu } from "lucide-react"

export default function ResponseViewer() {
  const { responseBody, responseStatus, isLoading } = usePlaygroundStore()

  // Calculate lines
  const linesCount = responseBody ? responseBody.split("\n").length : 1
  const lineNumbers = Array.from({ length: Math.max(1, linesCount) }, (_, i) => i + 1)

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-sm overflow-hidden text-left flex flex-col h-[280px]">
      <div className="p-3 bg-slate-950 border-b border-slate-800 flex justify-between items-center text-slate-100 select-none">
        <span className="text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 font-mono">
          <Cpu className="w-4 h-4 text-blue-500" />
          Response Headers & Body
        </span>
        {responseStatus !== null && (
          <span
            className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono ${
              responseStatus >= 200 && responseStatus < 300
                ? "bg-emerald-950/40 text-emerald-400 border border-emerald-900/50"
                : "bg-rose-950/40 text-rose-450 border border-rose-900/50"
            }`}
          >
            HTTP {responseStatus}
          </span>
        )}
      </div>

      <div className="flex-1 flex overflow-hidden font-mono text-xs leading-relaxed relative">
        {/* Line Numbers */}
        <div className="w-10 bg-slate-950/70 text-right pr-2.5 py-4 text-slate-600 select-none border-r border-slate-800/50">
          {lineNumbers.map((num) => (
            <div key={num}>{num}</div>
          ))}
        </div>

        {/* Output Pre Body */}
        <div className="flex-1 overflow-auto py-4 px-3 text-slate-100 whitespace-pre">
          {isLoading ? (
            <div className="flex items-center gap-2 text-blue-400 animate-pulse font-bold">
              <span className="h-2 w-2 rounded-full bg-blue-500 animate-ping"></span>
              Waiting for API Endpoint Response...
            </div>
          ) : responseBody ? (
            <code>{responseBody}</code>
          ) : (
            <span className="text-slate-500 italic">No request executed yet. Click Send Request to test the endpoint.</span>
          )}
        </div>
      </div>
    </div>
  )
}
