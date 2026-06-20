"use client"

import React from "react"
import Link from "next/link"
import { usePathname, useParams } from "next/navigation"
import { useNavigationStore } from "../infrastructure/store/navigation-store"
import { useAuthStore } from "../infrastructure/store/auth-store"
import { getFilteredNavigationMenu } from "../infrastructure/navigation/menuConfig"
import WorkspaceSwitcher from "./WorkspaceSwitcher"
import { useTranslations } from "next-intl"

import {
  LayoutDashboard,
  Calendar,
  Bed,
  Users,
  Brush,
  BarChart3,
  CreditCard,
  Settings,
  User,
  ChevronLeft,
  Menu
} from "lucide-react"

interface SidebarIconProps {
  name: string
  className?: string
}

function SidebarIcon({ name, className }: SidebarIconProps) {
  const icons: Record<string, React.ComponentType<any>> = {
    LayoutDashboard,
    Calendar,
    Bed,
    Users,
    Brush,
    BarChart3,
    CreditCard,
    Settings,
    User
  }
  const IconComponent = icons[name] || LayoutDashboard
  return <IconComponent className={className} />
}

export default function AppSidebar() {
  const pathname = usePathname() || ""
  const params = useParams()
  const locale = (params?.locale as string) || "en"
  const t = useTranslations("common")

  const { isSidebarOpen, toggleSidebar } = useNavigationStore()
  const { user } = useAuthStore()

  const userRole = user?.role || "FRONT_DESK"
  const menuItems = getFilteredNavigationMenu(userRole)

  return (
    <aside
      aria-label="Application sidebar"
      className={`fixed top-0 bottom-0 left-0 z-20 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 transition-all duration-300 ${
        isSidebarOpen ? "w-64" : "w-16"
      }`}
    >
      {/* Top Brand Block */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-slate-100 dark:border-slate-900">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-sm flex-shrink-0">
            S
          </div>
          {isSidebarOpen && (
            <span className="font-extrabold tracking-tight text-slate-800 dark:text-slate-100 text-sm">
              Smartflexi <span className="text-blue-600 text-xs font-normal">PMS</span>
            </span>
          )}
        </div>

        {isSidebarOpen && (
          <button
            onClick={toggleSidebar}
            aria-label="Collapse sidebar"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 focus:outline-none"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Workspace Switcher */}
      <div className={`p-3 border-b border-slate-100 dark:border-slate-900 ${isSidebarOpen ? "" : "flex justify-center"}`}>
        {isSidebarOpen ? <WorkspaceSwitcher /> : (
          <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 font-bold text-xs select-none">
            W
          </div>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-2 py-4 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => {
          // Check if link is active
          const isLinkActive = pathname === `/${locale}${item.href}` || 
            (item.href !== "/dashboard" && pathname.startsWith(`/${locale}${item.href}`))
          
          return (
            <Link
              key={item.key}
              href={`/${locale}${item.href}`}
              aria-label={t(item.titleKey)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                isLinkActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/10"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900/60 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <SidebarIcon name={item.iconName} className="w-4.5 h-4.5 flex-shrink-0" />
              {isSidebarOpen && <span className="truncate">{t(item.titleKey)}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Expand Button when Collapsed */}
      {!isSidebarOpen && (
        <div className="p-3 border-t border-slate-100 dark:border-slate-900 flex justify-center">
          <button
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-400 hover:text-slate-600 focus:outline-none"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      )}
    </aside>
  )
}
