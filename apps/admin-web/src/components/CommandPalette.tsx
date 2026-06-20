"use client"

import React, { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { useAuthStore } from "../infrastructure/store/auth-store"
import { dummyThemeStore } from "@smartflexi/shared-design-system"

interface CommandItem {
  name: string
  category: string
  action: () => void
}

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)
  const router = useRouter()
  const { logout } = useAuthStore()
  const { toggleTheme } = dummyThemeStore()
  const inputRef = useRef<HTMLInputElement>(null)

  const commands: CommandItem[] = [
    { name: "Go to Dashboard", category: "Navigation", action: () => router.push("/en/dashboard") },
    { name: "Go to Bookings Desk", category: "Navigation", action: () => router.push("/en/bookings") },
    { name: "Go to Inventory & Rates", category: "Navigation", action: () => router.push("/en/inventory") },
    { name: "Go to Guests List", category: "Navigation", action: () => router.push("/en/guests") },
    { name: "Go to Housekeeping Cleaning Queue", category: "Navigation", action: () => router.push("/en/housekeeping") },
    { name: "Go to Revenue Analytics", category: "Navigation", action: () => router.push("/en/analytics") },
    { name: "Go to Billings & Payments", category: "Navigation", action: () => router.push("/en/payments") },
    { name: "Go to System Settings", category: "Navigation", action: () => router.push("/en/settings") },
    { name: "Go to My Profile", category: "Navigation", action: () => router.push("/en/profile") },
    { name: "Toggle Light/Dark Theme", category: "Preferences", action: () => toggleTheme() },
    { name: "Log Out of Session", category: "Account", action: () => { logout(); router.push("/en/login"); } }
  ]

  const filteredCommands = commands.filter((cmd) =>
    cmd.name.toLowerCase().includes(search.toLowerCase()) ||
    cmd.category.toLowerCase().includes(search.toLowerCase())
  )

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setIsOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  useEffect(() => {
    if (isOpen) {
      setSearch("")
      setActiveIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setIsOpen(false)
    } else if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex((prev) => (prev + 1) % Math.max(1, filteredCommands.length))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex((prev) => (prev - 1 + filteredCommands.length) % Math.max(1, filteredCommands.length))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (filteredCommands[activeIndex]) {
        filteredCommands[activeIndex].action()
        setIsOpen(false)
      }
    }
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        aria-label="Open Command Palette"
        className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-900/50 text-slate-400 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none"
      >
        <span>Search actions...</span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 pointer-events-none select-none rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-1.5 font-mono text-[10px] font-medium text-slate-400">
          <span>Ctrl</span>K
        </kbd>
      </button>
    )
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 overflow-y-auto bg-slate-900/60 backdrop-blur-sm"
      onKeyDown={handleKeyDown}
    >
      <div className="fixed inset-0" onClick={() => setIsOpen(false)} />
      <div className="relative w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl ring-1 ring-black ring-opacity-5 overflow-hidden transition-all">
        {/* Input */}
        <div className="flex items-center border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <svg className="w-5 h-5 text-slate-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent border-0 p-0 text-slate-800 dark:text-slate-100 placeholder-slate-400 text-sm focus:ring-0 focus:outline-none"
            placeholder="Search commands, views, configuration..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setActiveIndex(0)
            }}
          />
        </div>

        {/* List */}
        <div className="max-h-80 overflow-y-auto p-2">
          {filteredCommands.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">No commands found.</p>
          ) : (
            filteredCommands.map((cmd, idx) => (
              <button
                key={cmd.name}
                onClick={() => {
                  cmd.action()
                  setIsOpen(false)
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-left text-xs transition-colors ${
                  idx === activeIndex
                    ? "bg-blue-600 text-white"
                    : "hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300"
                }`}
              >
                <span>{cmd.name}</span>
                <span className={`px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-semibold ${
                  idx === activeIndex ? "bg-blue-500 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                }`}>
                  {cmd.category}
                </span>
              </button>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 bg-slate-50 dark:bg-slate-900/50 px-4 py-2 border-t border-slate-100 dark:border-slate-800/80 font-mono text-[9px] text-slate-400">
          <span>↑↓ to navigate</span>
          <span>↵ to select</span>
          <span>esc to close</span>
        </div>
      </div>
    </div>
  )
}
