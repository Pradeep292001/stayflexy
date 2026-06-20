import { useProviderStore, OTAProvider } from "../infrastructure/store/provider-store"
import { useChannelStore, ActiveChannel } from "../infrastructure/store/channel-store"
import { useMappingStore, RoomMapping } from "../infrastructure/store/mapping-store"
import { useSyncStore, SyncRecord } from "../infrastructure/store/sync-store"
import { useReservationStore, OTAReservation } from "../infrastructure/store/reservation-store"

describe("Channel Manager & OTA Operations Core UI System Tests", () => {
  beforeEach(() => {
    // Reset Provider Store Baseline
    useProviderStore.setState({
      providers: [
        { id: "OTA-BOOKING", name: "Booking.com", connectionStatus: "connected", syncStatus: "synced", lastSync: "2026-06-14 10:00", health: "healthy", logo: "Booking" }
      ],
      backupProviders: null
    })

    // Reset Channel Store Baseline
    useChannelStore.setState({
      activeChannels: [
        { id: "AC-101", providerId: "OTA-BOOKING", channelName: "Booking.com Default", hotelId: "H-001", isActive: true, rateMultiplier: 1.15, connectedRatePlans: ["Standard Rate"] }
      ],
      backupChannels: null
    })

    // Reset Mapping Store Baseline
    useMappingStore.setState({
      mappings: [
        {
          id: "MAP-501",
          localRoomTypeId: "RT-STANDARD",
          localRoomTypeName: "Standard Queen",
          channelId: "AC-101",
          channelRoomId: "BK-STD-889",
          channelRoomName: "Standard Room (Queen)",
          maxOccupancy: 2,
          isValid: true,
          lastValidated: "2026-06-14 10:00"
        }
      ],
      backupMappings: null
    })

    // Reset Sync Store Baseline
    useSyncStore.setState({
      syncHistory: [
        { id: "SYN-8001", providerId: "OTA-BOOKING", providerName: "Booking.com", syncType: "availability", status: "completed", details: "Initial sync", timestamp: "2026-06-14 10:00" }
      ],
      backupSync: null
    })

    // Reset Reservation Store Baseline
    useReservationStore.setState({
      reservations: [
        { id: "RES-OTA-001", channelId: "AC-101", providerName: "Booking.com", guestName: "Sarah Connor", roomTypeName: "Standard Queen", checkInDate: "2026-06-15", checkOutDate: "2026-06-17", totalAmount: 345, status: "imported" }
      ],
      backupReservations: null
    })
  })

  describe("Provider Store Operations", () => {
    test("should toggle connection status", () => {
      const store = useProviderStore.getState()
      store.toggleConnection("OTA-BOOKING")

      expect(useProviderStore.getState().providers[0].connectionStatus).toBe("disconnected")
    })

    test("should set provider health and support rollback", () => {
      const store = useProviderStore.getState()
      store.saveBackup()

      store.setProviderHealth("OTA-BOOKING", "outage")
      expect(useProviderStore.getState().providers[0].health).toBe("outage")

      store.rollback()
      expect(useProviderStore.getState().providers[0].health).toBe("healthy")
    })

    test("should handle WS ota.sync.completed event", () => {
      const store = useProviderStore.getState()
      store.handleWSProviderEvent("ota.sync.completed", { providerId: "OTA-BOOKING" })

      expect(useProviderStore.getState().providers[0].syncStatus).toBe("synced")
    })
  })

  describe("Channel Store Operations", () => {
    test("should update rate plans markup multiplier", () => {
      const store = useChannelStore.getState()
      store.updateRateMultiplier("AC-101", 1.25)

      expect(useChannelStore.getState().activeChannels[0].rateMultiplier).toBe(1.25)
    })
  })

  describe("Mapping Store Operations", () => {
    test("should add new room mappings and run validations check", () => {
      const store = useMappingStore.getState()
      const newMap: RoomMapping = {
        id: "MAP-502",
        localRoomTypeId: "", // Incomplete local mapping
        localRoomTypeName: "",
        channelId: "AC-101",
        channelRoomId: "BK-DLX-901",
        channelRoomName: "Deluxe Suite King",
        maxOccupancy: 4,
        isValid: true,
        lastValidated: "2026-06-14 10:00"
      }

      store.addMapping(newMap)
      expect(useMappingStore.getState().mappings.length).toBe(2)

      store.validateAllMappings()
      expect(useMappingStore.getState().mappings[0].isValid).toBe(false) // Mapped to incomplete local ID
    })
  })

  describe("Sync Store Operations", () => {
    test("should log synchronizations logs", () => {
      const store = useSyncStore.getState()
      const record: SyncRecord = {
        id: "SYN-8002",
        providerId: "OTA-BOOKING",
        providerName: "Booking.com",
        syncType: "pricing",
        status: "completed",
        details: "Pushed Standard Rate $150",
        timestamp: "2026-06-14 10:05"
      }

      store.logSyncRecord(record)
      expect(useSyncStore.getState().syncHistory.length).toBe(2)
      expect(useSyncStore.getState().syncHistory[0].id).toBe("SYN-8002")
    })

    test("should handle WS ota.sync.failed event", () => {
      const store = useSyncStore.getState()
      store.handleWSSyncEvent("ota.sync.failed", {
        providerId: "OTA-BOOKING",
        providerName: "Booking.com",
        syncType: "availability",
        details: "Websocket sync fails timeout"
      })

      expect(useSyncStore.getState().syncHistory.length).toBe(2)
      expect(useSyncStore.getState().syncHistory[0].status).toBe("failed")
    })
  })

  describe("Reservation Store Operations", () => {
    test("should handle WS booking.created OTA events imports", () => {
      const store = useReservationStore.getState()
      store.handleWSReservationEvent("booking.created", {
        id: "RES-WS-1234",
        isOTA: true,
        channelId: "AC-101",
        providerName: "Booking.com",
        guestName: "Sarah Connor (Sim)",
        roomTypeName: "Standard Queen",
        checkInDate: "2026-06-15",
        checkOutDate: "2026-06-17",
        totalAmount: 345,
        status: "imported"
      })

      expect(useReservationStore.getState().reservations.length).toBe(2)
      expect(useReservationStore.getState().reservations[0].id).toBe("RES-WS-1234")
    })
  })
})
