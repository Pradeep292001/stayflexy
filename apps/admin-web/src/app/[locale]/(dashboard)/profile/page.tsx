"use client"

import React from "react"
import PageContainer from "../../../../components/PageContainer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@smartflexi/shared-design-system"
import { useAuthStore } from "../../../../infrastructure/store/auth-store"

export default function ProfilePage() {
  const { user } = useAuthStore()

  return (
    <PageContainer
      title="User Profile"
      description="Inspect your active operator account details, permissions, and session logs."
    >
      <Card>
        <CardHeader>
          <CardTitle>Operator Account Details</CardTitle>
          <CardDescription>Authentication context summary</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-slate-500">
            This module displays your operator profile details. All authenticated roles are authorized to access this route.
          </p>
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border space-y-2 font-mono text-xs">
            <div>User ID: <span className="text-blue-500 font-bold">{user?.id || "N/A"}</span></div>
            <div>Full Name: <span className="text-blue-500 font-bold">{user ? `${user.firstName} ${user.lastName}` : "N/A"}</span></div>
            <div>Email Account: <span className="text-blue-500 font-bold">{user?.email || "N/A"}</span></div>
            <div>Assigned Role: <span className="text-blue-500 font-bold">{user?.role || "N/A"}</span></div>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
