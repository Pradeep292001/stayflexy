"use client"

import React, { useState } from "react"
import { useWorkspaceStore } from "../infrastructure/store/workspace-store"

export default function WorkspaceSwitcher() {
  const { workspaces, activeWorkspaceId, setActiveWorkspaceId } = useWorkspaceStore()
  const [isOpen, setIsOpen] = useState(false)

  const activeWorkspace = workspaces.find(w => w.id === activeWorkspaceId) || workspaces[0]

  const handleSelect = (id: string) => {
    setActiveWorkspaceId(id)
    setIsOpen(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Switch workspace console"
        className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
        <span className="truncate max-w-[140px]">{activeWorkspace?.name}</span>
        <svg
          className={`w-4 h-4 ml-1 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setIsOpen(false)} />
          <ul
            role="listbox"
            className="absolute left-0 mt-2 w-64 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-1.5 shadow-lg ring-1 ring-black ring-opacity-5 z-40 focus:outline-none"
          >
            {workspaces.map((ws) => (
              <li
                key={ws.id}
                role="option"
                aria-selected={ws.id === activeWorkspaceId}
                onClick={() => handleSelect(ws.id)}
                className={`flex flex-col px-3 py-2 text-left rounded-md text-xs cursor-pointer select-none transition-colors ${
                  ws.id === activeWorkspaceId
                    ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-semibold"
                    : "hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300"
                }`}
              >
                <span className="font-medium text-sm">{ws.name}</span>
                <span className="text-slate-400 dark:text-slate-500 font-light mt-0.5">{ws.description}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
