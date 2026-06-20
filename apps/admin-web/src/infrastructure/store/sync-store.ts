import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface SyncRecord {
  id: string
  providerId: string // e.g. OTA-BOOKING
  providerName: string // e.g. Booking.com
  syncType: "availability" | "pricing" | "inventory" | "all"
  status: "completed" | "failed" | "syncing"
  details: string
  timestamp: string
}

interface SyncState {
  syncHistory: SyncRecord[]
  backupSync: SyncRecord[] | null

  // Actions
  logSyncRecord: (record: SyncRecord) => void
  updateSyncRecordStatus: (id: string, status: SyncRecord["status"], details?: string) => void
  handleWSSyncEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockSyncHistory: SyncRecord[] = [
  { id: "SYN-8001", providerId: "OTA-BOOKING", providerName: "Booking.com", syncType: "availability", status: "completed", details: "Pushed 14 available allotments standard/deluxe rooms.", timestamp: "2026-06-14 10:30" },
  { id: "SYN-8002", providerId: "OTA-EXPEDIA", providerName: "Expedia", syncType: "pricing", status: "completed", details: "Pushed rate plans updates Standard Rate $150.", timestamp: "2026-06-14 10:28" },
  { id: "SYN-8003", providerId: "OTA-AGODA", providerName: "Agoda", syncType: "inventory", status: "failed", details: "Timeout error during channel API payload delivery.", timestamp: "2026-06-13 18:00" }
]

export const useSyncStore = create<SyncState>()(
  persist(
    (set, get) => ({
      syncHistory: mockSyncHistory,
      backupSync: null,

      logSyncRecord: (record) =>
        set((state) => ({ syncHistory: [record, ...state.syncHistory] })),

      updateSyncRecordStatus: (id, status, details) =>
        set((state) => ({
          syncHistory: state.syncHistory.map((rec) =>
            rec.id === id ? { ...rec, status, details: details || rec.details } : rec
          )
        })),

      handleWSSyncEvent: (eventType, payload) => {
        const history = get().syncHistory

        switch (eventType) {
          case "ota.sync.completed": {
            const newRecord: SyncRecord = {
              id: "SYN-" + Math.floor(8000 + Math.random() * 1000),
              providerId: payload.providerId || "OTA-GENERIC",
              providerName: payload.providerName || "OTA Channel",
              syncType: payload.syncType || "all",
              status: "completed",
              details: payload.details || "WebSocket automatic synchronization successful.",
              timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
            }
            set({ syncHistory: [newRecord, ...history] })
            break
          }
          case "ota.sync.failed": {
            const newRecord: SyncRecord = {
              id: "SYN-" + Math.floor(8000 + Math.random() * 1000),
              providerId: payload.providerId || "OTA-GENERIC",
              providerName: payload.providerName || "OTA Channel",
              syncType: payload.syncType || "all",
              status: "failed",
              details: payload.details || "WebSocket synchronization failure reported.",
              timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
            }
            set({ syncHistory: [newRecord, ...history] })
            break
          }
        }
      },

      saveBackup: () => set((state) => ({ backupSync: [...state.syncHistory] })),
      rollback: () => set((state) => ({ syncHistory: state.backupSync || state.syncHistory, backupSync: null })),
      clearBackup: () => set({ backupSync: null })
    }),
    {
      name: "smartflexi-ota-sync-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
