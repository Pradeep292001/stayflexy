import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface WorkflowNode {
  id: string
  type: "trigger" | "condition" | "action" | "delay"
  label: string
  config: any
  position: { x: number; y: number }
}

export interface Workflow {
  id: string
  name: string
  description: string
  isActive: boolean
  nodes: WorkflowNode[]
  createdDate: string
  lastModified: string
}

interface WorkflowState {
  workflows: Workflow[]
  backupWorkflows: Workflow[] | null

  // Actions
  addWorkflow: (wf: Workflow) => void
  deleteWorkflow: (id: string) => void
  toggleWorkflowActive: (id: string) => void
  updateWorkflowNodes: (id: string, nodes: WorkflowNode[]) => void
  handleWSWorkflowEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockWorkflows: Workflow[] = [
  {
    id: "WF-101",
    name: "Automated Check-in Task Assignment",
    description: "Assign a standard check-in walkthrough task to the concierge when a guest checks in.",
    isActive: true,
    nodes: [
      { id: "node-1", type: "trigger", label: "Booking Checked In", config: { event: "booking.checked_in" }, position: { x: 50, y: 150 } },
      { id: "node-2", type: "condition", label: "Is Room Class Presidential?", config: { field: "roomClass", value: "Presidential" }, position: { x: 250, y: 150 } },
      { id: "node-3", type: "action", label: "Create Butler Welcome Task", config: { action: "create_task", assignee: "Concierge" }, position: { x: 450, y: 150 } }
    ],
    createdDate: "2026-06-13 14:00",
    lastModified: "2026-06-14 10:00"
  },
  {
    id: "WF-102",
    name: "Pre-Arrival Loyalty Welcome Email",
    description: "Send a luxury digital voucher to VIP guests 24 hours prior to scheduled reservation check-in.",
    isActive: true,
    nodes: [
      { id: "node-1", type: "trigger", label: "Booking Created", config: { event: "booking.created" }, position: { x: 50, y: 100 } },
      { id: "node-2", type: "condition", label: "Is Guest Tier VIP?", config: { field: "guestTier", value: "VIP" }, position: { x: 250, y: 100 } },
      { id: "node-3", type: "delay", label: "Wait 2 Hours", config: { duration: 120 }, position: { x: 450, y: 100 } },
      { id: "node-4", type: "action", label: "Send Loyalty Coupon Email", config: { action: "send_notification" }, position: { x: 650, y: 100 } }
    ],
    createdDate: "2026-06-12 12:00",
    lastModified: "2026-06-14 09:30"
  }
]

export const useWorkflowStore = create<WorkflowState>()(
  persist(
    (set, get) => ({
      workflows: mockWorkflows,
      backupWorkflows: null,

      addWorkflow: (wf) =>
        set((state) => ({ workflows: [wf, ...state.workflows] })),

      deleteWorkflow: (id) =>
        set((state) => ({ workflows: state.workflows.filter((w) => w.id !== id) })),

      toggleWorkflowActive: (id) =>
        set((state) => ({
          workflows: state.workflows.map((w) =>
            w.id === id ? { ...w, isActive: !w.isActive, lastModified: new Date().toISOString().slice(0, 16).replace("T", " ") } : w
          )
        })),

      updateWorkflowNodes: (id, nodes) =>
        set((state) => ({
          workflows: state.workflows.map((w) =>
            w.id === id ? { ...w, nodes, lastModified: new Date().toISOString().slice(0, 16).replace("T", " ") } : w
          )
        })),

      handleWSWorkflowEvent: (eventType, payload) => {
        // Handle websocket events
        if (eventType === "workflow.updated" || eventType === "workflow.created") {
          const workflows = get().workflows
          const exists = workflows.some((w) => w.id === payload.id)
          if (exists) {
            set({
              workflows: workflows.map((w) => (w.id === payload.id ? { ...w, ...payload } : w))
            })
          } else {
            set({
              workflows: [
                {
                  id: payload.id,
                  name: payload.name || "WS Automation",
                  description: payload.description || "Simulated sync entry",
                  isActive: payload.isActive ?? true,
                  nodes: payload.nodes || [],
                  createdDate: new Date().toISOString().slice(0, 16).replace("T", " "),
                  lastModified: new Date().toISOString().slice(0, 16).replace("T", " ")
                },
                ...workflows
              ]
            })
          }
        }
      },

      saveBackup: () => set((state) => ({ backupWorkflows: [...state.workflows] })),
      rollback: () => set((state) => ({ workflows: state.backupWorkflows || state.workflows, backupWorkflows: null })),
      clearBackup: () => set({ backupWorkflows: null })
    }),
    {
      name: "smartflexi-automation-workflows-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
