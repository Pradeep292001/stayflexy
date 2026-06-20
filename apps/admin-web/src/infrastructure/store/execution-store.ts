import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface WorkflowExecution {
  id: string
  workflowId: string
  workflowName: string
  status: "completed" | "failed" | "retrying" | "running"
  startedTime: string
  finishedTime: string | null
  triggeredBy: string // e.g. booking.checked_in
  details: string
  failureNodeId?: string
}

interface ExecutionState {
  executions: WorkflowExecution[]
  backupExecutions: WorkflowExecution[] | null

  // Actions
  logExecution: (exec: WorkflowExecution) => void
  updateExecutionStatus: (id: string, status: WorkflowExecution["status"], finishedTime?: string, details?: string) => void
  handleWSExecutionEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockExecutions: WorkflowExecution[] = [
  {
    id: "EX-9001",
    workflowId: "WF-101",
    workflowName: "Automated Check-in Task Assignment",
    status: "completed",
    startedTime: "2026-06-14 10:00:01",
    finishedTime: "2026-06-14 10:00:03",
    triggeredBy: "booking.checked_in",
    details: "Checked in room 305. Rule matched. Butler Welcome Task successfully assigned to Concierge team."
  },
  {
    id: "EX-9002",
    workflowId: "WF-102",
    workflowName: "Pre-Arrival Loyalty Welcome Email",
    status: "failed",
    startedTime: "2026-06-14 09:30:15",
    finishedTime: "2026-06-14 09:30:17",
    triggeredBy: "booking.created",
    details: "API server timeout during email notification dispatch.",
    failureNodeId: "node-4"
  },
  {
    id: "EX-9003",
    workflowId: "WF-102",
    workflowName: "Pre-Arrival Loyalty Welcome Email",
    status: "retrying",
    startedTime: "2026-06-14 09:35:00",
    finishedTime: null,
    triggeredBy: "booking.created",
    details: "Retry attempt 2/3. Rescheduling delivery channel gateway."
  }
]

export const useExecutionStore = create<ExecutionState>()(
  persist(
    (set, get) => ({
      executions: mockExecutions,
      backupExecutions: null,

      logExecution: (exec) =>
        set((state) => ({ executions: [exec, ...state.executions] })),

      updateExecutionStatus: (id, status, finishedTime, details) =>
        set((state) => ({
          executions: state.executions.map((e) =>
            e.id === id
              ? {
                  ...e,
                  status,
                  finishedTime: finishedTime || e.finishedTime,
                  details: details || e.details
                }
              : e
          )
        })),

      handleWSExecutionEvent: (eventType, payload) => {
        const executions = get().executions
        const exists = executions.some((e) => e.id === payload.id)

        switch (eventType) {
          case "workflow.executed":
            if (!exists) {
              const newExec: WorkflowExecution = {
                id: payload.id,
                workflowId: payload.workflowId || "WF-N/A",
                workflowName: payload.workflowName || "WS Triggered Workflow",
                status: "completed",
                startedTime: new Date().toISOString().slice(0, 19).replace("T", " "),
                finishedTime: new Date().toISOString().slice(0, 19).replace("T", " "),
                triggeredBy: payload.triggeredBy || "booking.created",
                details: payload.details || "WebSocket automatic execution completed."
              }
              set({ executions: [newExec, ...executions] })
            }
            break

          case "workflow.failed":
            if (!exists) {
              const newExec: WorkflowExecution = {
                id: payload.id,
                workflowId: payload.workflowId || "WF-N/A",
                workflowName: payload.workflowName || "WS Triggered Workflow",
                status: "failed",
                startedTime: new Date().toISOString().slice(0, 19).replace("T", " "),
                finishedTime: new Date().toISOString().slice(0, 19).replace("T", " "),
                triggeredBy: payload.triggeredBy || "booking.created",
                details: payload.details || "WebSocket execution error reported.",
                failureNodeId: payload.failureNodeId
              }
              set({ executions: [newExec, ...executions] })
            }
            break
        }
      },

      saveBackup: () => set((state) => ({ backupExecutions: [...state.executions] })),
      rollback: () => set((state) => ({ executions: state.backupExecutions || state.executions, backupExecutions: null })),
      clearBackup: () => set({ backupExecutions: null })
    }),
    {
      name: "smartflexi-automation-executions-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
