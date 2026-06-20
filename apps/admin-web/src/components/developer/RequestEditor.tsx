"use client"

import React from "react"
import { usePlaygroundStore } from "@/infrastructure/store/playground-store"
import { Terminal } from "lucide-react"

export default function RequestEditor() {
  const { requestBody, setRequestBody } = usePlaygroundStore()

  // Calculate line numbers
  const linesCount = requestBody.split("\n").length
  const lineNumbers = Array.from({ length: Math.max(1, linesCount) }, (_, i) => i + 1)

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-sm overflow-hidden text-left flex flex-col h-[280px]">
      <div className="p-3 bg-slate-950 border-b border-slate-800 flex justify-between items-center text-slate-100 select-none">
        <span className="text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 font-mono">
          <Terminal className="w-4 h-4 text-blue-500" />
          Request Payload JSON Body
        </span>
        <span className="text-[9px] text-slate-450 font-mono">JSON</span>
      </div>

      <div className="flex-1 flex overflow-hidden font-mono text-xs leading-relaxed">
        {/* Line Numbers */}
        <div className="w-10 bg-slate-950/70 text-right pr-2.5 py-4 text-slate-600 select-none border-r border-slate-800/50">
          {lineNumbers.map((num) => (
            <div key={num}>{num}</div>
          ))}
        </div>

        {/* Text Area Code Body */}
        <textarea
          value={requestBody}
          onChange={(e) => setRequestBody(e.target.value)}
          spellCheck={false}
          className="flex-1 bg-transparent text-slate-100 border-none outline-none focus:ring-0 resize-none py-4 px-3 font-mono text-xs leading-relaxed focus:outline-none"
          placeholder="{}"
        />
      </div>
    </div>
  )
}
