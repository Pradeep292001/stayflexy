"use client"

import React, { useState } from "react"
import PageContainer from "@/components/PageContainer"
import RoomCleaningBoard from "@/components/housekeeping/RoomCleaningBoard"
import KanbanBoard from "@/components/housekeeping/KanbanBoard"
import TaskTable from "@/components/housekeeping/TaskTable"
import { ClipboardList, LayoutGrid, Kanban } from "lucide-react"

export default function HousekeepingTasksPage() {
  const [activeTab, setActiveTab] = useState<"board" | "kanban" | "table">("board")

  return (
    <PageContainer
      title="Housekeeping Tasks Registry"
      description="Manage room cleaning workflows, prioritize housekeeping jobs, and track cleaning status updates."
    >
      {/* Tabs selectors */}
      <div className="flex flex-wrap gap-2 mb-6 border-b pb-3 text-left">
        <button
          onClick={() => setActiveTab("board")}
          className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg border transition-all ${
            activeTab === "board"
              ? "bg-slate-900 border-slate-900 text-white dark:bg-slate-100 dark:border-slate-100 dark:text-slate-900"
              : "border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 bg-white dark:bg-slate-950"
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          Room Cleaning Board
        </button>

        <button
          onClick={() => setActiveTab("kanban")}
          className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg border transition-all ${
            activeTab === "kanban"
              ? "bg-slate-900 border-slate-900 text-white dark:bg-slate-100 dark:border-slate-100 dark:text-slate-900"
              : "border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 bg-white dark:bg-slate-950"
          }`}
        >
          <Kanban className="w-3.5 h-3.5" />
          Tasks Workflow Kanban
        </button>

        <button
          onClick={() => setActiveTab("table")}
          className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg border transition-all ${
            activeTab === "table"
              ? "bg-slate-900 border-slate-900 text-white dark:bg-slate-100 dark:border-slate-100 dark:text-slate-900"
              : "border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 bg-white dark:bg-slate-950"
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          Tasks Search List
        </button>
      </div>

      {/* Render Active Tab */}
      <div className="animate-in fade-in duration-200">
        {activeTab === "board" && <RoomCleaningBoard />}
        {activeTab === "kanban" && <KanbanBoard />}
        {activeTab === "table" && <TaskTable />}
      </div>
    </PageContainer>
  )
}
