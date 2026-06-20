import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface RoomMapping {
  id: string
  localRoomTypeId: string // e.g. RT-STANDARD
  localRoomTypeName: string // e.g. Standard Room
  channelId: string // e.g. AC-101
  channelRoomId: string // OTA channel identifier, e.g. "BK-STD-889"
  channelRoomName: string // e.g. "Standard King Bed"
  maxOccupancy: number
  isValid: boolean
  lastValidated: string
}

interface MappingState {
  mappings: RoomMapping[]
  backupMappings: RoomMapping[] | null

  // Actions
  addMapping: (mapping: RoomMapping) => void
  removeMapping: (id: string) => void
  updateMapping: (id: string, updates: Partial<RoomMapping>) => void
  validateAllMappings: () => void
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockMappings: RoomMapping[] = [
  {
    id: "MAP-501",
    localRoomTypeId: "RT-STANDARD",
    localRoomTypeName: "Standard Queen",
    channelId: "AC-101",
    channelRoomId: "BK-STD-889",
    channelRoomName: "Standard Room (Queen Bed)",
    maxOccupancy: 2,
    isValid: true,
    lastValidated: "2026-06-14 10:00"
  },
  {
    id: "MAP-502",
    localRoomTypeId: "RT-DELUXE",
    localRoomTypeName: "Deluxe Suite",
    channelId: "AC-101",
    channelRoomId: "BK-DLX-901",
    channelRoomName: "Deluxe Suite (King Bed)",
    maxOccupancy: 4,
    isValid: true,
    lastValidated: "2026-06-14 10:00"
  },
  {
    id: "MAP-503",
    localRoomTypeId: "RT-PRE presidential",
    localRoomTypeName: "Presidential Suite",
    channelId: "AC-102",
    channelRoomId: "EXP-PRES-102",
    channelRoomName: "Presidential Luxury Suite",
    maxOccupancy: 6,
    isValid: false, // Incomplete/Invalid mapping example
    lastValidated: "2026-06-13 15:30"
  }
]

export const useMappingStore = create<MappingState>()(
  persist(
    (set) => ({
      mappings: mockMappings,
      backupMappings: null,

      addMapping: (mapping) =>
        set((state) => ({ mappings: [mapping, ...state.mappings] })),

      removeMapping: (id) =>
        set((state) => ({ mappings: state.mappings.filter((m) => m.id !== id) })),

      updateMapping: (id, updates) =>
        set((state) => ({
          mappings: state.mappings.map((m) =>
            m.id === id ? { ...m, ...updates, lastValidated: new Date().toISOString().slice(0, 16).replace("T", " ") } : m
          )
        })),

      validateAllMappings: () =>
        set((state) => ({
          mappings: state.mappings.map((m) => ({
            ...m,
            isValid: m.channelRoomId !== "" && m.localRoomTypeId !== "" && m.maxOccupancy > 0,
            lastValidated: new Date().toISOString().slice(0, 16).replace("T", " ")
          }))
        })),

      saveBackup: () => set((state) => ({ backupMappings: [...state.mappings] })),
      rollback: () => set((state) => ({ mappings: state.backupMappings || state.mappings, backupMappings: null })),
      clearBackup: () => set({ backupMappings: null })
    }),
    {
      name: "smartflexi-ota-mapping-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
