import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface WebhookEndpoint {
  id: string
  url: string
  status: "active" | "disabled"
  secretSignature: string
  events: string[]
  description: string
}

export interface WebhookDeliveryLog {
  id: string
  endpointUrl: string
  eventTriggered: string
  responseCode: number
  status: "success" | "failed"
  timestamp: string
}

interface WebhookState {
  endpoints: WebhookEndpoint[]
  deliveryHistory: WebhookDeliveryLog[]
  backupEndpoints: WebhookEndpoint[] | null

  // Actions
  addEndpoint: (endpoint: WebhookEndpoint) => void
  removeEndpoint: (id: string) => void
  toggleEndpointActive: (id: string) => void
  logDelivery: (log: WebhookDeliveryLog) => void
  handleWSWebhookEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockEndpoints: WebhookEndpoint[] = [
  {
    id: "wh_001",
    url: "https://api.integrationpartner.com/smartflexi-webhooks",
    status: "active",
    secretSignature: "whsec_88921...aa92",
    events: ["booking.created", "booking.checked_in", "payment.completed"],
    description: "Syncs reservation updates directly with local CRM systems."
  },
  {
    id: "wh_002",
    url: "https://smartflexi-analytics.io/webhooks",
    status: "disabled",
    secretSignature: "whsec_22904...bb11",
    events: ["payment.completed", "inventory.updated"],
    description: "Custom metrics aggregation server endpoint."
  }
]

const mockDeliveries: WebhookDeliveryLog[] = [
  { id: "del_8001", endpointUrl: "https://api.integrationpartner.com/smartflexi-webhooks", eventTriggered: "booking.created", responseCode: 200, status: "success", timestamp: "2026-06-14 10:45" },
  { id: "del_8002", endpointUrl: "https://smartflexi-analytics.io/webhooks", eventTriggered: "payment.completed", responseCode: 502, status: "failed", timestamp: "2026-06-14 10:40" }
]

export const useWebhookStore = create<WebhookState>()(
  persist(
    (set, get) => ({
      endpoints: mockEndpoints,
      deliveryHistory: mockDeliveries,
      backupEndpoints: null,

      addEndpoint: (endpoint) =>
        set((state) => ({ endpoints: [endpoint, ...state.endpoints] })),

      removeEndpoint: (id) =>
        set((state) => ({ endpoints: state.endpoints.filter((ep) => ep.id !== id) })),

      toggleEndpointActive: (id) =>
        set((state) => ({
          endpoints: state.endpoints.map((ep) =>
            ep.id === id ? { ...ep, status: ep.status === "active" ? "disabled" : "active" } : ep
          )
        })),

      logDelivery: (log) =>
        set((state) => ({ deliveryHistory: [log, ...state.deliveryHistory] })),

      handleWSWebhookEvent: (eventType, payload) => {
        const history = get().deliveryHistory

        switch (eventType) {
          case "webhook.sent": {
            const newLog: WebhookDeliveryLog = {
              id: "del_" + Math.floor(8000 + Math.random() * 1000),
              endpointUrl: payload.url || "https://example.com/endpoint",
              eventTriggered: payload.event || "booking.created",
              responseCode: 200,
              status: "success",
              timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
            }
            set({ deliveryHistory: [newLog, ...history] })
            break
          }
          case "webhook.failed": {
            const newLog: WebhookDeliveryLog = {
              id: "del_" + Math.floor(8000 + Math.random() * 1000),
              endpointUrl: payload.url || "https://example.com/endpoint",
              eventTriggered: payload.event || "booking.created",
              responseCode: payload.code || 500,
              status: "failed",
              timestamp: new Date().toISOString().slice(0, 16).replace("T", " ")
            }
            set({ deliveryHistory: [newLog, ...history] })
            break
          }
        }
      },

      saveBackup: () => set((state) => ({ backupEndpoints: [...state.endpoints] })),
      rollback: () => set((state) => ({ endpoints: state.backupEndpoints || state.endpoints, backupEndpoints: null })),
      clearBackup: () => set({ backupEndpoints: null })
    }),
    {
      name: "smartflexi-dev-webhooks-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
