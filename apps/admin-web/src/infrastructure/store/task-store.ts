import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface HousekeepingTask {
  id: string
  title: string
  description: string
  roomId: string
  roomNumber: string
  priority: "low" | "medium" | "high" | "urgent"
  status: "pending" | "assigned" | "in_progress" | "completed" | "verified"
  assignedStaffId: string | null
  dueDate: string
  createdDate: string
}

interface TaskState {
  tasks: HousekeepingTask[]
  backupTasks: HousekeepingTask[] | null

  // Actions
  createTask: (task: HousekeepingTask) => void
  updateTaskStatus: (id: string, status: HousekeepingTask["status"]) => void
  assignTask: (id: string, staffId: string | null) => void
  deleteTask: (id: string) => void

  // WebSocket event integration
  handleWSTaskEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockTasks: HousekeepingTask[] = [
  {
    id: "HK-101",
    title: "Deep Room Clean",
    description: "Vacuum, sanitize bathroom, replace sheets & amenities.",
    roomId: "R-102",
    roomNumber: "102",
    priority: "high",
    status: "pending",
    assignedStaffId: null,
    dueDate: "2026-06-13 14:00",
    createdDate: "2026-06-13 10:00"
  },
  {
    id: "HK-102",
    title: "Daily Touchup Clean",
    description: "Empty trash, replace towels, restock mini bar.",
    roomId: "R-103",
    roomNumber: "103",
    priority: "low",
    status: "assigned",
    assignedStaffId: "ST-01",
    dueDate: "2026-06-13 16:00",
    createdDate: "2026-06-13 11:00"
  },
  {
    id: "HK-103",
    title: "Post-Checkout Turn Clean",
    description: "Full check-out clean checklist. Prepare for incoming VIP check-in.",
    roomId: "R-101",
    roomNumber: "101",
    priority: "urgent",
    status: "in_progress",
    assignedStaffId: "ST-02",
    dueDate: "2026-06-13 13:00",
    createdDate: "2026-06-13 09:30"
  }
]

export const useTaskStore = create<TaskState>()(
  persist(
    (set, get) => ({
      tasks: mockTasks,
      backupTasks: null,

      createTask: (task) =>
        set((state) => ({ tasks: [task, ...state.tasks] })),

      updateTaskStatus: (id, status) =>
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === id ? { ...t, status } : t))
        })),

      assignTask: (id, staffId) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  assignedStaffId: staffId,
                  status: staffId && t.status === "pending" ? "assigned" : t.status
                }
              : t
          )
        })),

      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id)
        })),

      handleWSTaskEvent: (eventType, payload) => {
        const tasks = get().tasks
        const exists = tasks.some((t) => t.id === payload.id)

        switch (eventType) {
          case "housekeeping.task.created":
            if (!exists) {
              const newT: HousekeepingTask = {
                id: payload.id,
                title: payload.title || "Clean task",
                description: payload.description || "",
                roomId: payload.roomId || "",
                roomNumber: payload.roomNumber || "",
                priority: payload.priority || "medium",
                status: payload.status || "pending",
                assignedStaffId: payload.assignedStaffId || null,
                dueDate: payload.dueDate || new Date().toISOString(),
                createdDate: new Date().toISOString().slice(0, 16).replace("T", " ")
              }
              set({ tasks: [newT, ...tasks] })
            }
            break

          case "housekeeping.task.assigned":
            if (exists) {
              get().assignTask(payload.id, payload.assignedStaffId)
            }
            break

          case "housekeeping.task.completed":
            if (exists) {
              get().updateTaskStatus(payload.id, "completed")
            }
            break
        }
      },

      saveBackup: () => set((state) => ({ backupTasks: [...state.tasks] })),
      rollback: () => set((state) => ({ tasks: state.backupTasks || state.tasks, backupTasks: null })),
      clearBackup: () => set({ backupTasks: null })
    }),
    {
      name: "smartflexi-tasks-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
