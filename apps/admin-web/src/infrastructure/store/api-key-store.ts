import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface ApiKey {
  id: string
  name: string
  secretKey: string
  status: "active" | "revoked"
  permissions: "read" | "write" | "admin"
  createdDate: string
  expirationDate: string
}

interface ApiKeyState {
  apiKeys: ApiKey[]
  backupApiKeys: ApiKey[] | null

  // Actions
  createApiKey: (key: ApiKey) => void
  rotateApiKey: (id: string) => void
  revokeApiKey: (id: string) => void
  handleWSApiKeyEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockApiKeys: ApiKey[] = [
  {
    id: "key_001",
    name: "Production PMS Integration",
    secretKey: "sk_live_51O2aB...3kY9",
    status: "active",
    permissions: "admin",
    createdDate: "2026-06-13 10:00",
    expirationDate: "2027-06-13 10:00"
  },
  {
    id: "key_002",
    name: "Developer Sandboxed Token",
    secretKey: "sk_test_51O2aC...7aR2",
    status: "active",
    permissions: "read",
    createdDate: "2026-06-14 09:00",
    expirationDate: "2026-12-14 09:00"
  }
]

export const useApiKeyStore = create<ApiKeyState>()(
  persist(
    (set, get) => ({
      apiKeys: mockApiKeys,
      backupApiKeys: null,

      createApiKey: (key) =>
        set((state) => ({ apiKeys: [key, ...state.apiKeys] })),

      rotateApiKey: (id) =>
        set((state) => ({
          apiKeys: state.apiKeys.map((k) =>
            k.id === id
              ? {
                  ...k,
                  secretKey: "sk_live_" + Math.random().toString(36).substring(2, 15) + "..." + Math.random().toString(36).substring(2, 6),
                  createdDate: new Date().toISOString().slice(0, 16).replace("T", " ")
                }
              : k
          )
        })),

      revokeApiKey: (id) =>
        set((state) => ({
          apiKeys: state.apiKeys.map((k) => (k.id === id ? { ...k, status: "revoked" } : k))
        })),

      handleWSApiKeyEvent: (eventType, payload) => {
        const keys = get().apiKeys
        const exists = keys.some((k) => k.id === payload.id)

        switch (eventType) {
          case "api.key.created":
            if (!exists) {
              const newKey: ApiKey = {
                id: payload.id,
                name: payload.name || "WS Key",
                secretKey: payload.secretKey || "sk_live_ws...",
                status: "active",
                permissions: payload.permissions || "read",
                createdDate: new Date().toISOString().slice(0, 16).replace("T", " "),
                expirationDate: payload.expirationDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
              }
              set({ apiKeys: [newKey, ...keys] })
            }
            break

          case "api.key.revoked":
            if (exists) {
              get().revokeApiKey(payload.id)
            }
            break
        }
      },

      saveBackup: () => set((state) => ({ backupApiKeys: [...state.apiKeys] })),
      rollback: () => set((state) => ({ apiKeys: state.backupApiKeys || state.apiKeys, backupApiKeys: null })),
      clearBackup: () => set({ backupApiKeys: null })
    }),
    {
      name: "smartflexi-dev-api-keys-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
