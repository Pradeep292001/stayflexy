import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface ApiRequestLog {
  id: string
  method: "GET" | "POST" | "PUT" | "DELETE"
  path: string
  statusCode: number
  latencyMs: number
  ipAddress: string
  timestamp: string
}

interface DeveloperState {
  logs: ApiRequestLog[]
  dailyRequestCount: number
  averageLatencyMs: number
  successRate: number
  backupLogs: ApiRequestLog[] | null

  // Actions
  logRequest: (log: ApiRequestLog) => void
  setStats: (count: number, latency: number, rate: number) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockRequestLogs: ApiRequestLog[] = [
  { id: "req_9001", method: "GET", path: "/v1/bookings", statusCode: 200, latencyMs: 45, ipAddress: "192.168.1.100", timestamp: "2026-06-14 11:05:01" },
  { id: "req_9002", method: "POST", path: "/v1/charges", statusCode: 201, latencyMs: 120, ipAddress: "192.168.1.100", timestamp: "2026-06-14 11:04:15" },
  { id: "req_9003", method: "GET", path: "/v1/folios/RT-PRE presidential", statusCode: 404, latencyMs: 32, ipAddress: "10.0.4.15", timestamp: "2026-06-14 11:00:00" },
  { id: "req_9004", method: "GET", path: "/v1/bookings", statusCode: 429, latencyMs: 12, ipAddress: "10.0.4.15", timestamp: "2026-06-14 10:59:58" } // Rate Limit Error
]

export const useDeveloperStore = create<DeveloperState>()(
  persist(
    (set) => ({
      logs: mockRequestLogs,
      dailyRequestCount: 84290,
      averageLatencyMs: 78,
      successRate: 98.4,
      backupLogs: null,

      logRequest: (log) =>
        set((state) => ({ logs: [log, ...state.logs] })),

      setStats: (dailyRequestCount, averageLatencyMs, successRate) =>
        set({ dailyRequestCount, averageLatencyMs, successRate }),

      saveBackup: () => set((state) => ({ backupLogs: [...state.logs] })),
      rollback: () => set((state) => ({ logs: state.backupLogs || state.logs, backupLogs: null })),
      clearBackup: () => set({ backupLogs: null })
    }),
    {
      name: "smartflexi-dev-portal-logs-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
