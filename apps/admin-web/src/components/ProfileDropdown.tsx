"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuthStore } from "../infrastructure/store/auth-store"

export default function ProfileDropdown() {
  const { user, logout } = useAuthStore()
  const [isOpen, setIsOpen] = useState(false)
  const router = useRouter()

  const handleLogout = () => {
    logout()
    router.push("/en/login")
  }

  const handleNavigate = (path: string) => {
    router.push(`/en${path}`)
    setIsOpen(false)
  }

  // Get user initials for avatar
  const getInitials = () => {
    if (!user) return "U"
    const first = user.firstName?.[0] || ""
    const last = user.lastName?.[0] || ""
    return (first + last).toUpperCase() || user.email[0].toUpperCase()
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label="User profile menu"
        className="flex items-center gap-2 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
          {getInitials()}
        </div>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-56 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-1.5 shadow-lg z-40">
            {/* User Header */}
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-900 text-left">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {user ? `${user.firstName} ${user.lastName}` : "Smartflexi User"}
              </p>
              <p className="text-xs text-slate-400 truncate mt-0.5">{user?.email || "operator@smartflexi.com"}</p>
              <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                {user?.role?.replace("_", " ") || "HOTEL OPERATOR"}
              </span>
            </div>

            {/* Menu Items */}
            <ul className="py-1">
              <li>
                <button
                  onClick={() => handleNavigate("/profile")}
                  className="w-full text-left px-3 py-2 rounded-md text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
                >
                  My Profile
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNavigate("/settings")}
                  className="w-full text-left px-3 py-2 rounded-md text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
                >
                  System Settings
                </button>
              </li>
            </ul>

            {/* Logout Action */}
            <div className="border-t border-slate-100 dark:border-slate-900 pt-1.5 mt-1">
              <button
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 rounded-md text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors font-medium"
              >
                Log Out
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
