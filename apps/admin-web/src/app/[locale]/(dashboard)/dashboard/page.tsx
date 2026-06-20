"use client"

import React, { useState, useEffect, useRef } from "react"
import { useTranslations } from "next-intl"
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@smartflexi/shared-design-system"
import { useAuthStore } from "../../../../infrastructure/store/auth-store"
import { useOrganizationStore } from "../../../../infrastructure/store/organization-store"
import { useHotelStore } from "../../../../infrastructure/store/hotel-store"
import { useWidgetStore } from "../../../../infrastructure/store/widget-store"
import { useDashboardStore } from "../../../../infrastructure/store/dashboard-store"
import { WebSocketClient, WebSocketEvent } from "../../../../infrastructure/websocket/WebSocketClient"
import PageContainer from "../../../../components/PageContainer"
import KPICards from "../../../../shared/widgets/KPICards"
import { RenderWidget, widgetRegistry } from "../../../../shared/widgets/WidgetRegistry"
import { Settings, Eye, EyeOff, LayoutGrid } from "lucide-react"

export default function DashboardPage() {
  const t = useTranslations("dashboard")
  const { user } = useAuthStore()
  const { activeOrganizationId } = useOrganizationStore()
  const { activeHotelId } = useHotelStore()
  const { widgets, toggleWidgetVisibility } = useWidgetStore()
  const { simulateWebSocketEvent } = useDashboardStore()

  const [showConfig, setShowConfig] = useState(false)
  const wsClientRef = useRef<WebSocketClient | null>(null)

  const userRole = user?.role || "FRONT_DESK"

  // Filter widgets by active user role permission
  const permittedWidgets = widgets.filter(w => {
    const reg = widgetRegistry[w.id]
    return reg?.defaultRoles.includes(userRole)
  })

  // Establish WebSocket connection when organization/hotel context changes
  useEffect(() => {
    if (!activeOrganizationId || !activeHotelId) return

    const wsUrl = process.env.NEXT_PUBLIC_WEBSOCKET_URL || "http://localhost:3000"
    const client = new WebSocketClient(
      wsUrl,
      activeOrganizationId,
      activeHotelId,
      (event: WebSocketEvent) => {
        // Feed the WebSocket events directly into the centralized dashboard store!
        simulateWebSocketEvent(event.eventType, event.payload)

        // Dispatch local window event for bell badge triggers
        const customEvent = new CustomEvent("ws-event-received", {
          detail: { type: event.eventType, payload: event.payload }
        })
        window.dispatchEvent(customEvent)
      },
      (err) => {
        console.error("[WebSocket Client Error]:", err)
      }
    )

    client.connect()
    
    // Subscribe to transactional event mappings
    client.subscribe("occupancy.updated")
    client.subscribe("room.status.updated")
    client.subscribe("booking.created")
    client.subscribe("booking.checked_in")
    client.subscribe("booking.checked_out")
    client.subscribe("room.cleaned")
    client.subscribe("payment.completed")

    wsClientRef.current = client

    return () => {
      client.disconnect()
      wsClientRef.current = null
    }
  }, [activeOrganizationId, activeHotelId, simulateWebSocketEvent])

  return (
    <PageContainer
      title={t("title")}
      description={t("welcome")}
      action={
        <div className="flex items-center gap-2">
          {/* Configure Widgets Button */}
          <button
            onClick={() => setShowConfig(!showConfig)}
            aria-label="Customize widgets layout"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 shadow-sm transition-colors focus:outline-none"
          >
            <Settings className="w-3.5 h-3.5" />
            Customize Layout
          </button>
          
          <span className="px-2.5 py-1.5 rounded-md text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            Role: {userRole?.replace("_", " ")}
          </span>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Customize Widgets Drawer Panel */}
        {showConfig && (
          <Card className="animate-in slide-in-from-top duration-300 border-dashed border-blue-200 dark:border-blue-900 bg-blue-50/5 dark:bg-blue-950/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                <LayoutGrid className="w-4 h-4 text-blue-500" />
                Customize Widget Visibility
              </CardTitle>
              <CardDescription className="text-xs">Toggle panels visibility (layout configuration persists in browser storage)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2.5">
                {permittedWidgets.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => toggleWidgetVisibility(w.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all ${
                      w.visible
                        ? "bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-900 text-blue-600 dark:text-blue-400 shadow-sm"
                        : "border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900/60"
                    }`}
                  >
                    {w.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {w.name}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 1. Core KPIs Cards Panel */}
        {widgets.find(w => w.id === "kpi-metrics")?.visible && <KPICards />}

        {/* 2. Responsive Dashboard Widgets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {permittedWidgets
            .filter(w => w.visible && w.id !== "kpi-metrics")
            .map((w) => (
              <div
                key={w.id}
                className={`transition-all duration-300 ${
                  ["revenue", "occupancy-trend", "booking-trend"].includes(w.id)
                    ? "md:col-span-2 lg:col-span-2"
                    : ""
                }`}
              >
                <RenderWidget id={w.id} role={userRole} />
              </div>
            ))}
        </div>
      </div>
    </PageContainer>
  )
}
