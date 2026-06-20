"use client"

import React, { useEffect } from "react"
import { useNavigationStore } from "../../../infrastructure/store/navigation-store"
import { useAuthStore } from "../../../infrastructure/store/auth-store"
import { dummyThemeStore } from "@smartflexi/shared-design-system"
import AppSidebar from "../../../components/AppSidebar"
import AppHeader from "../../../components/AppHeader"

interface DashboardLayoutProps {
  children: React.ReactNode
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const { isSidebarOpen } = useNavigationStore()
  const { hydrateFromCookies, isAuthenticated } = useAuthStore()
  const { theme } = dummyThemeStore()

  // Hydrate user session from cookies on mount
  useEffect(() => {
    hydrateFromCookies()
  }, [hydrateFromCookies])

  return (
    <div className={`flex min-h-screen ${theme === "dark" ? "dark bg-slate-900 text-white" : "bg-slate-50 text-slate-900"}`}>
      {/* Sidebar Navigation */}
      <AppSidebar />

      {/* Main content frame */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
          isSidebarOpen ? "pl-64" : "pl-16"
        }`}
      >
        {/* Header toolbar */}
        <AppHeader />

        {/* Content body */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          {children}
        </div>

        {/* Semantic Footer */}
        <footer className="py-4 px-6 border-t border-slate-200 dark:border-slate-800 text-center text-[10px] text-slate-400 font-medium bg-white dark:bg-slate-950/40">
          Smartflexi PMS Admin Console © {new Date().getFullYear()} - Enterprise Property Management System
        </footer>
      </div>
    </div>
  )
}
