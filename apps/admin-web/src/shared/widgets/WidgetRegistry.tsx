"use client"

import React from "react"
import dynamic from "next/dynamic"
import WidgetBoundary from "./WidgetBoundary"
import { User } from "../../infrastructure/store/auth-store"

function WidgetSkeleton({ name }: { name: string }) {
  return (
    <div className="w-full min-h-[200px] border border-slate-200 dark:border-slate-800 rounded-xl p-5 bg-white dark:bg-slate-950/40 animate-pulse">
      <div className="flex justify-between items-center mb-4">
        <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded-md" />
        <div className="h-3 w-16 bg-slate-100 dark:bg-slate-900 rounded-md" />
      </div>
      <div className="space-y-2.5">
        <div className="h-3 w-full bg-slate-100 dark:bg-slate-900 rounded-md" />
        <div className="h-3 w-5/6 bg-slate-100 dark:bg-slate-900 rounded-md" />
        <div className="h-3 w-2/3 bg-slate-100 dark:bg-slate-900 rounded-md" />
      </div>
    </div>
  )
}

// Lazy load each widget to optimize initial page loads
const OccupancyWidget = dynamic(() => import("./OccupancyWidget"), {
  loading: () => <WidgetSkeleton name="Occupancy Gauge" />
})

const ArrivalsWidget = dynamic(() => import("./ArrivalsWidget"), {
  loading: () => <WidgetSkeleton name="Arrivals Board" />
})

const DeparturesWidget = dynamic(() => import("./DeparturesWidget"), {
  loading: () => <WidgetSkeleton name="Departures Board" />
})

const RevenueWidget = dynamic(() => import("./RevenueWidget"), {
  loading: () => <WidgetSkeleton name="Revenue Chart" />
})

const RoomStatusWidget = dynamic(() => import("./RoomStatusWidget"), {
  loading: () => <WidgetSkeleton name="Room Condition" />
})

const HousekeepingWidget = dynamic(() => import("./HousekeepingWidget"), {
  loading: () => <WidgetSkeleton name="Housekeeping Queue" />
})

const NotificationsWidget = dynamic(() => import("./NotificationsWidget"), {
  loading: () => <WidgetSkeleton name="Alerts List" />
})

const ActivityFeedWidget = dynamic(() => import("./ActivityFeedWidget"), {
  loading: () => <WidgetSkeleton name="Activity Feed" />
})

const QuickActionsWidget = dynamic(() => import("./QuickActionsWidget"), {
  loading: () => <WidgetSkeleton name="Quick Actions" />
})

const OccupancyTrendChart = dynamic(() => import("./OccupancyTrendChart"), {
  loading: () => <WidgetSkeleton name="Occupancy Trend Chart" />
})

const BookingTrendChart = dynamic(() => import("./BookingTrendChart"), {
  loading: () => <WidgetSkeleton name="Booking Trend Chart" />
})

export const widgetRegistry: Record<
  string,
  {
    name: string
    component: React.ComponentType<any>
    defaultRoles: User["role"][]
  }
> = {
  occupancy: {
    name: "Occupancy Rate Gauge",
    component: OccupancyWidget,
    defaultRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "REVENUE_TEAM"]
  },
  arrivals: {
    name: "Arrivals Board",
    component: ArrivalsWidget,
    defaultRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK"]
  },
  departures: {
    name: "Departures Board",
    component: DeparturesWidget,
    defaultRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK"]
  },
  revenue: {
    name: "Revenue Analysis Chart",
    component: RevenueWidget,
    defaultRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "REVENUE_TEAM"]
  },
  "room-status": {
    name: "Room Condition Summary",
    component: RoomStatusWidget,
    defaultRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "HOUSEKEEPER"]
  },
  housekeeping: {
    name: "Cleaning Assignment Queue",
    component: HousekeepingWidget,
    defaultRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "HOUSEKEEPER"]
  },
  notifications: {
    name: "Recent Operations Alerts",
    component: NotificationsWidget,
    defaultRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "REVENUE_TEAM", "HOUSEKEEPER"]
  },
  "activity-feed": {
    name: "Real-time Operations Feed",
    component: ActivityFeedWidget,
    defaultRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "REVENUE_TEAM", "HOUSEKEEPER"]
  },
  "quick-actions": {
    name: "Quick Front-Desk Actions",
    component: QuickActionsWidget,
    defaultRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK"]
  },
  "occupancy-trend": {
    name: "Occupancy Trend Chart",
    component: OccupancyTrendChart,
    defaultRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "REVENUE_TEAM"]
  },
  "booking-trend": {
    name: "Booking Trend Chart",
    component: BookingTrendChart,
    defaultRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "HOTEL_MANAGER", "FRONT_DESK", "REVENUE_TEAM"]
  }
}

interface RenderWidgetProps {
  id: string
  role: User["role"]
}

export function RenderWidget({ id, role }: RenderWidgetProps) {
  const registered = widgetRegistry[id]
  
  if (!registered) {
    return null
  }

  // Check role-based permission access
  if (!registered.defaultRoles.includes(role)) {
    return null
  }

  const WidgetComponent = registered.component

  return (
    <WidgetBoundary widgetName={registered.name}>
      <WidgetComponent />
    </WidgetBoundary>
  )
}
