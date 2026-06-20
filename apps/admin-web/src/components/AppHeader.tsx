"use client"

import React from "react"
import { useNavigationStore } from "../infrastructure/store/navigation-store"
import { dummyThemeStore } from "@smartflexi/shared-design-system"
import Breadcrumbs from "./Breadcrumbs"
import CommandPalette from "./CommandPalette"
import HotelSwitcher from "./HotelSwitcher"
import NotificationBell from "./NotificationBell"
import ProfileDropdown from "./ProfileDropdown"
import { Menu, Sun, Moon } from "lucide-react"

export default function AppHeader() {
  const { isSidebarOpen, toggleSidebar } = useNavigationStore()
  const { theme, toggleTheme } = dummyThemeStore()

  return (
    <header className="sticky top-0 right-0 z-10 flex items-center justify-between h-16 px-4 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80 backdrop-blur-sm shadow-sm transition-all duration-300">
      {/* Left Block: Menu toggle and Breadcrumbs */}
      <div className="flex items-center gap-3">
        {!isSidebarOpen && (
          <button
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 focus:outline-none"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="hidden sm:block">
          <Breadcrumbs />
        </div>
      </div>

      {/* Right Block: Switchers and Profile items */}
      <div className="flex items-center gap-3">
        {/* Command Search */}
        <CommandPalette />

        {/* Org/Hotel Context Switchers */}
        <HotelSwitcher />

        {/* Notification Bell */}
        <NotificationBell />

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors focus:outline-none"
        >
          {theme === "light" ? <Moon className="w-4.5 h-4.5" /> : <Sun className="w-4.5 h-4.5" />}
        </button>

        {/* Divider */}
        <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 hidden xs:block" />

        {/* User Profile */}
        <ProfileDropdown />
      </div>
    </header>
  )
}
