import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface RoomType {
  id: string
  name: string
  code: string
  basePrice: number
  capacity: number
  amenities: string[]
  totalRooms: number
}

export interface Allotment {
  date: string // YYYY-MM-DD
  roomTypeId: string
  availableCount: number
  price: number
  blockedCount: number
}

interface InventoryState {
  roomTypes: RoomType[]
  allotments: Allotment[]
  backupState: { roomTypes: RoomType[]; allotments: Allotment[] } | null

  // Room Type Actions
  addRoomType: (roomType: RoomType) => void
  updateRoomType: (id: string, updates: Partial<RoomType>) => void
  deleteRoomType: (id: string) => void

  // Allotment Actions
  setAllotment: (date: string, roomTypeId: string, updates: Partial<Allotment>) => void
  bulkUpdateAllotments: (startDate: string, endDate: string, roomTypeId: string, updates: Partial<Allotment>) => void
  
  // WebSocket event integration
  handleWSInventoryEvent: (eventType: string, payload: any) => void

  // Rollback Controls
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const defaultRoomTypes: RoomType[] = [
  {
    id: "RT-DELUXE",
    name: "Deluxe Suite",
    code: "DLX",
    basePrice: 150,
    capacity: 2,
    amenities: ["Free Wi-Fi", "Air Conditioning", "Mini Bar", "Room Service", "HD Smart TV"],
    totalRooms: 10
  },
  {
    id: "RT-DOUBLE",
    name: "Double Family Room",
    code: "DBL",
    basePrice: 200,
    capacity: 4,
    amenities: ["Free Wi-Fi", "Air Conditioning", "Safe Box", "Private Balcony", "Microwave"],
    totalRooms: 8
  },
  {
    id: "RT-SINGLE",
    name: "Standard Single",
    code: "SGL",
    basePrice: 90,
    capacity: 1,
    amenities: ["Free Wi-Fi", "Air Conditioning", "Desk Workspace", "Hair Dryer"],
    totalRooms: 12
  },
  {
    id: "RT-SUITE",
    name: "Presidential Suite",
    code: "STE",
    basePrice: 450,
    capacity: 5,
    amenities: ["Free Wi-Fi", "Air Conditioning", "Kitchenette", "Jacuzzi", "Ocean View", "VIP Lounge Access"],
    totalRooms: 3
  }
]

const initialAllotments: Allotment[] = []
const today = new Date()
for (let i = 0; i < 30; i++) {
  const dateStr = new Date(today.getTime() + i * 86400000).toISOString().split("T")[0]
  defaultRoomTypes.forEach((rt) => {
    initialAllotments.push({
      date: dateStr,
      roomTypeId: rt.id,
      availableCount: rt.totalRooms,
      price: rt.basePrice,
      blockedCount: 0
    })
  })
}

export const useInventoryStore = create<InventoryState>()(
  persist(
    (set, get) => ({
      roomTypes: defaultRoomTypes,
      allotments: initialAllotments,
      backupState: null,

      addRoomType: (roomType) =>
        set((state) => ({ roomTypes: [...state.roomTypes, roomType] })),

      updateRoomType: (id, updates) =>
        set((state) => ({
          roomTypes: state.roomTypes.map((rt) =>
            rt.id === id ? { ...rt, ...updates } : rt
          )
        })),

      deleteRoomType: (id) =>
        set((state) => ({
          roomTypes: state.roomTypes.filter((rt) => rt.id !== id),
          allotments: state.allotments.filter((a) => a.roomTypeId !== id)
        })),

      setAllotment: (date, roomTypeId, updates) =>
        set((state) => {
          const exists = state.allotments.some((a) => a.date === date && a.roomTypeId === roomTypeId)
          if (exists) {
            return {
              allotments: state.allotments.map((a) =>
                a.date === date && a.roomTypeId === roomTypeId
                  ? { ...a, ...updates }
                  : a
              )
            }
          } else {
            const rt = state.roomTypes.find((r) => r.id === roomTypeId)
            const newAllotment: Allotment = {
              date,
              roomTypeId,
              availableCount: updates.availableCount ?? (rt ? rt.totalRooms : 5),
              price: updates.price ?? (rt ? rt.basePrice : 100),
              blockedCount: updates.blockedCount ?? 0
            }
            return { allotments: [...state.allotments, newAllotment] }
          }
        }),

      bulkUpdateAllotments: (startDate, endDate, roomTypeId, updates) =>
        set((state) => {
          const start = new Date(startDate)
          const end = new Date(endDate)
          const targetDates: string[] = []
          
          for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            targetDates.push(d.toISOString().split("T")[0])
          }

          const updatedAllotments = [...state.allotments]
          targetDates.forEach((date) => {
            const idx = updatedAllotments.findIndex((a) => a.date === date && a.roomTypeId === roomTypeId)
            if (idx > -1) {
              updatedAllotments[idx] = { ...updatedAllotments[idx], ...updates }
            } else {
              const rt = state.roomTypes.find((r) => r.id === roomTypeId)
              updatedAllotments.push({
                date,
                roomTypeId,
                availableCount: updates.availableCount ?? (rt ? rt.totalRooms : 5),
                price: updates.price ?? (rt ? rt.basePrice : 100),
                blockedCount: updates.blockedCount ?? 0
              })
            }
          })

          return { allotments: updatedAllotments }
        }),

      handleWSInventoryEvent: (eventType, payload) => {
        const { date, roomTypeId } = payload
        if (!date || !roomTypeId) return

        switch (eventType) {
          case "inventory.updated":
            get().setAllotment(date, roomTypeId, {
              price: payload.price,
              availableCount: payload.availableCount
            })
            break

          case "inventory.reserved":
            const current = get().allotments.find((a) => a.date === date && a.roomTypeId === roomTypeId)
            if (current) {
              get().setAllotment(date, roomTypeId, {
                availableCount: Math.max(0, current.availableCount - (payload.quantity || 1))
              })
            }
            break

          case "inventory.released":
            const currentRel = get().allotments.find((a) => a.date === date && a.roomTypeId === roomTypeId)
            if (currentRel) {
              const rt = get().roomTypes.find((r) => r.id === roomTypeId)
              const maxRooms = rt ? rt.totalRooms : 10
              get().setAllotment(date, roomTypeId, {
                availableCount: Math.min(maxRooms, currentRel.availableCount + (payload.quantity || 1))
              })
            }
            break
        }
      },

      saveBackup: () =>
        set((state) => ({
          backupState: {
            roomTypes: [...state.roomTypes],
            allotments: [...state.allotments]
          }
        })),

      rollback: () =>
        set((state) => ({
          roomTypes: state.backupState?.roomTypes || state.roomTypes,
          allotments: state.backupState?.allotments || state.allotments,
          backupState: null
        })),

      clearBackup: () => set({ backupState: null })
    }),
    {
      name: "smartflexi-inventory-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
