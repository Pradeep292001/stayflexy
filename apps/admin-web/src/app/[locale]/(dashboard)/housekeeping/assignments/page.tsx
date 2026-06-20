"use client"

import React from "react"
import PageContainer from "@/components/PageContainer"
import AssignmentBoard from "@/components/housekeeping/AssignmentBoard"

export default function HousekeepingAssignmentsPage() {
  return (
    <PageContainer
      title="Housekeeping Assignments & Workload"
      description="Manage housekeeper assignments, distribute room cleaning workload, and monitor staff status logs."
    >
      <AssignmentBoard />
    </PageContainer>
  )
}
