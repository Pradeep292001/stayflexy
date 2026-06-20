import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface Notification {
  id: string
  title: string
  description: string
  timestamp: string
  unread: boolean
  category: "booking" | "payment" | "room" | "system"
}

interface NotificationState {
  notifications: Notification[]
  addNotification: (title: string, description: string, category: Notification["category"]) => void
  markAllRead: () => void
  markRead: (id: string) => void
  clearAll: () => void
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set) => ({
      notifications: [
        { id: "1", title: "PMS Console Loaded", description: "Successfully established console view.", timestamp: new Date().toLocaleTimeString(), unread: true, category: "system" },
        { id: "2", title: "WebSocket Connection Stable", description: "Gateway channel sync is active.", timestamp: new Date().toLocaleTimeString(), unread: true, category: "system" }
      ],

      addNotification: (title, description, category) =>
        set((state) => ({
          notifications: [
            {
              id: Math.random().toString(36).substring(7),
              title,
              description,
              timestamp: new Date().toLocaleTimeString(),
              unread: true,
              category
            },
            ...state.notifications.slice(0, 49) // Keep last 50
          ]
        })),

      markAllRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, unread: false }))
        })),

      markRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, unread: false } : n
          )
        })),

      clearAll: () => set({ notifications: [] })
    }),
    {
      name: "smartflexi-notifications-storage",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
)
