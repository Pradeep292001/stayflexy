import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface OTAProvider {
  id: string
  name: string
  connectionStatus: "connected" | "disconnected" | "connecting"
  syncStatus: "synced" | "syncing" | "failed"
  lastSync: string
  health: "healthy" | "degraded" | "outage"
  logo: string
}

interface ProviderState {
  providers: OTAProvider[]
  backupProviders: OTAProvider[] | null

  // Actions
  toggleConnection: (id: string) => void
  setSyncStatus: (id: string, status: OTAProvider["syncStatus"]) => void
  setProviderHealth: (id: string, health: OTAProvider["health"]) => void
  triggerManualSync: (id: string) => void
  handleWSProviderEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockProviders: OTAProvider[] = [
  { id: "OTA-BOOKING", name: "Booking.com", connectionStatus: "connected", syncStatus: "synced", lastSync: "2026-06-14 10:30", health: "healthy", logo: "Booking.com" },
  { id: "OTA-EXPEDIA", name: "Expedia", connectionStatus: "connected", syncStatus: "synced", lastSync: "2026-06-14 10:28", health: "healthy", logo: "Expedia" },
  { id: "OTA-AIRBNB", name: "Airbnb", connectionStatus: "connected", syncStatus: "synced", lastSync: "2026-06-14 10:25", health: "healthy", logo: "Airbnb" },
  { id: "OTA-AGODA", name: "Agoda", connectionStatus: "disconnected", syncStatus: "failed", lastSync: "2026-06-13 18:00", health: "degraded", logo: "Agoda" },
  { id: "OTA-HOSTELWORLD", name: "Hostelworld", connectionStatus: "disconnected", syncStatus: "failed", lastSync: "2026-06-12 12:00", health: "healthy", logo: "Hostelworld" }
]

export const useProviderStore = create<ProviderState>()(
  persist(
    (set, get) => ({
      providers: mockProviders,
      backupProviders: null,

      toggleConnection: (id) =>
        set((state) => ({
          providers: state.providers.map((p) =>
            p.id === id
              ? {
                  ...p,
                  connectionStatus: p.connectionStatus === "connected" ? "disconnected" : "connected",
                  syncStatus: p.connectionStatus === "connected" ? "failed" : "synced"
                }
              : p
          )
        })),

      setSyncStatus: (id, status) =>
        set((state) => ({
          providers: state.providers.map((p) =>
            p.id === id ? { ...p, syncStatus: status, lastSync: new Date().toISOString().slice(0, 16).replace("T", " ") } : p
          )
        })),

      setProviderHealth: (id, health) =>
        set((state) => ({
          providers: state.providers.map((p) => (p.id === id ? { ...p, health } : p))
        })),

      triggerManualSync: (id) => {
        set((state) => ({
          providers: state.providers.map((p) => (p.id === id ? { ...p, syncStatus: "syncing" } : p))
        }))
        // Simulated completion
        setTimeout(() => {
          get().setSyncStatus(id, "synced")
        }, 1500)
      },

      handleWSProviderEvent: (eventType, payload) => {
        const { providers } = get()
        const exists = providers.some((p) => p.id === payload.providerId)
        if (!exists) return

        switch (eventType) {
          case "ota.sync.completed":
            get().setSyncStatus(payload.providerId, "synced")
            break
          case "ota.sync.failed":
            get().setSyncStatus(payload.providerId, "failed")
            break
        }
      },

      saveBackup: () => set((state) => ({ backupProviders: [...state.providers] })),
      rollback: () => set((state) => ({ providers: state.backupProviders || state.providers, backupProviders: null })),
      clearBackup: () => set({ backupProviders: null })
    }),
    {
      name: "smartflexi-ota-provider-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
