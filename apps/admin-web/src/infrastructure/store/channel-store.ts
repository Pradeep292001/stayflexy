import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

export interface ActiveChannel {
  id: string
  providerId: string // e.g. OTA-BOOKING
  channelName: string // e.g. Booking.com Standard
  hotelId: string
  isActive: boolean
  rateMultiplier: number // pricing modifier, e.g., 1.10 for 10% markup on this channel
  connectedRatePlans: string[]
}

interface ChannelState {
  activeChannels: ActiveChannel[]
  backupChannels: ActiveChannel[] | null

  // Actions
  addChannel: (channel: ActiveChannel) => void
  toggleChannelActive: (id: string) => void
  updateRateMultiplier: (id: string, multiplier: number) => void
  saveBackup: () => void
  rollback: () => void
  clearBackup: () => void
}

const mockActiveChannels: ActiveChannel[] = [
  { id: "AC-101", providerId: "OTA-BOOKING", channelName: "Booking.com Default", hotelId: "H-001", isActive: true, rateMultiplier: 1.15, connectedRatePlans: ["Standard Rate", "Non-Refundable"] },
  { id: "AC-102", providerId: "OTA-EXPEDIA", channelName: "Expedia Promo Channel", hotelId: "H-001", isActive: true, rateMultiplier: 1.10, connectedRatePlans: ["Standard Rate", "Corporate Promo"] },
  { id: "AC-103", providerId: "OTA-AIRBNB", channelName: "Airbnb Direct Listing", hotelId: "H-001", isActive: true, rateMultiplier: 1.00, connectedRatePlans: ["Standard Rate"] }
]

export const useChannelStore = create<ChannelState>()(
  persist(
    (set) => ({
      activeChannels: mockActiveChannels,
      backupChannels: null,

      addChannel: (channel) =>
        set((state) => ({ activeChannels: [channel, ...state.activeChannels] })),

      toggleChannelActive: (id) =>
        set((state) => ({
          activeChannels: state.activeChannels.map((c) =>
            c.id === id ? { ...c, isActive: !c.isActive } : c
          )
        })),

      updateRateMultiplier: (id, rateMultiplier) =>
        set((state) => ({
          activeChannels: state.activeChannels.map((c) =>
            c.id === id ? { ...c, rateMultiplier } : c
          )
        })),

      saveBackup: () => set((state) => ({ backupChannels: [...state.activeChannels] })),
      rollback: () => set((state) => ({ activeChannels: state.backupChannels || state.activeChannels, backupChannels: null })),
      clearBackup: () => set({ backupChannels: null })
    }),
    {
      name: "smartflexi-ota-active-channels-storage",
      storage: createJSONStorage(() => localStorage)
    }
  )
)
