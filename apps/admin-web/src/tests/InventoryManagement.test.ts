import { useRoomStore, Room } from "../infrastructure/store/room-store"
import { useInventoryStore, RoomType, Allotment } from "../infrastructure/store/inventory-store"
import { useMaintenanceStore, MaintenanceTicket } from "../infrastructure/store/maintenance-store"
import { useAvailabilityStore } from "../infrastructure/store/availability-store"

describe("Inventory & Room Management UI Core System Tests", () => {
  beforeEach(() => {
    // Reset room list to baseline
    useRoomStore.setState({
      rooms: [
        {
          id: "R-101",
          number: "101",
          roomTypeId: "RT-DELUXE",
          status: "available",
          housekeeperId: null,
          notes: "Near elevator.",
          blockedReason: null,
          blockedUntil: null,
          history: []
        }
      ]
    })

    // Reset inventory store to baseline
    useInventoryStore.setState({
      roomTypes: [
        {
          id: "RT-DELUXE",
          name: "Deluxe Suite",
          code: "DLX",
          basePrice: 150,
          capacity: 2,
          amenities: ["Free Wi-Fi"],
          totalRooms: 10
        }
      ],
      allotments: [
        {
          date: "2026-06-13",
          roomTypeId: "RT-DELUXE",
          availableCount: 10,
          price: 150,
          blockedCount: 0
        }
      ]
    })

    // Reset maintenance store to baseline
    useMaintenanceStore.setState({
      tickets: []
    })

    // Reset availability navigation
    useAvailabilityStore.setState({
      currentDate: "2026-06-13",
      selectedRoomTypeId: "ALL"
    })
  })

  describe("Room Store State Operations", () => {
    test("should support registering a new room unit", () => {
      const store = useRoomStore.getState()
      const newRoom: Room = {
        id: "R-102",
        number: "102",
        roomTypeId: "RT-DELUXE",
        status: "available",
        housekeeperId: null,
        notes: "Deep clean needed.",
        blockedReason: null,
        blockedUntil: null,
        history: []
      }

      store.addRoom(newRoom)
      const updated = useRoomStore.getState()
      expect(updated.rooms.length).toBe(2)
      expect(updated.rooms[1].number).toBe("102")
    })

    test("should update room status to dirty and housekeeping logs", () => {
      const store = useRoomStore.getState()
      store.updateRoomStatus("R-101", "dirty", "Guest checkout.")

      const updated = useRoomStore.getState()
      expect(updated.rooms[0].status).toBe("dirty")
      expect(updated.rooms[0].notes).toBe("Guest checkout.")
    })

    test("should assign housekeeping staff ID to cleaning units", () => {
      const store = useRoomStore.getState()
      store.assignHousekeeper("R-101", "HK-109")

      const updated = useRoomStore.getState()
      expect(updated.rooms[0].status).toBe("cleaning")
      expect(updated.rooms[0].housekeeperId).toBe("HK-109")
    })

    test("should block room with reason and release date parameters", () => {
      const store = useRoomStore.getState()
      store.blockRoom("R-101", "AC repair leak", "2026-06-15")

      const updated = useRoomStore.getState()
      expect(updated.rooms[0].status).toBe("blocked")
      expect(updated.rooms[0].blockedReason).toBe("AC repair leak")
      expect(updated.rooms[0].blockedUntil).toBe("2026-06-15")
    })

    test("should unblock blocked units and reset operational fields", () => {
      const store = useRoomStore.getState()
      store.blockRoom("R-101", "Owner Stay", "2026-06-20")
      store.unblockRoom("R-101")

      const updated = useRoomStore.getState()
      expect(updated.rooms[0].status).toBe("available")
      expect(updated.rooms[0].blockedReason).toBeNull()
      expect(updated.rooms[0].blockedUntil).toBeNull()
    })
  })

  describe("Inventory Store State Operations", () => {
    test("should support adding a new room category type", () => {
      const store = useInventoryStore.getState()
      const newCategory: RoomType = {
        id: "RT-SUITE",
        name: "Ocean Suite",
        code: "OCN",
        basePrice: 300,
        capacity: 4,
        amenities: ["Jacuzzi"],
        totalRooms: 5
      }

      store.addRoomType(newCategory)
      const updated = useInventoryStore.getState()
      expect(updated.roomTypes.length).toBe(2)
      expect(updated.roomTypes[1].id).toBe("RT-SUITE")
    })

    test("should update allotments prices and counts inline", () => {
      const store = useInventoryStore.getState()
      store.setAllotment("2026-06-13", "RT-DELUXE", { price: 175, availableCount: 8 })

      const updated = useInventoryStore.getState()
      expect(updated.allotments[0].price).toBe(175)
      expect(updated.allotments[0].availableCount).toBe(8)
    })

    test("should perform bulk overrides of allotments for range dates", () => {
      const store = useInventoryStore.getState()
      store.bulkUpdateAllotments("2026-06-13", "2026-06-15", "RT-DELUXE", { price: 190, availableCount: 5 })

      const updated = useInventoryStore.getState()
      // Filter allotments of RT-DELUXE
      const targets = updated.allotments.filter(a => a.roomTypeId === "RT-DELUXE")
      expect(targets.length).toBe(3) // 13, 14, 15
      expect(targets.every(t => t.price === 190 && t.availableCount === 5)).toBe(true)
    })
  })

  describe("Maintenance Store State Operations", () => {
    test("should create maintenance tickets and assign technicians", () => {
      const store = useMaintenanceStore.getState()
      const ticket: MaintenanceTicket = {
        id: "MNT-2001",
        roomId: "R-101",
        roomNumber: "101",
        title: "Broken Lock",
        description: "Door card swipe reader failed.",
        priority: "high",
        status: "pending",
        assignedStaff: null,
        createdDate: "2026-06-13 10:00",
        resolvedDate: null
      }

      store.createTicket(ticket)
      store.assignStaff("MNT-2001", "Dave Grohl")

      const updated = useMaintenanceStore.getState()
      expect(updated.tickets.length).toBe(1)
      expect(updated.tickets[0].assignedStaff).toBe("Dave Grohl")
      expect(updated.tickets[0].status).toBe("in_progress")
    })

    test("should resolve maintenance tickets", () => {
      const store = useMaintenanceStore.getState()
      const ticket: MaintenanceTicket = {
        id: "MNT-2001",
        roomId: "R-101",
        roomNumber: "101",
        title: "Broken Lock",
        description: "Door card swipe reader failed.",
        priority: "high",
        status: "pending",
        assignedStaff: null,
        createdDate: "2026-06-13 10:00",
        resolvedDate: null
      }

      store.createTicket(ticket)
      store.updateTicketStatus("MNT-2001", "resolved")

      const updated = useMaintenanceStore.getState()
      expect(updated.tickets[0].status).toBe("resolved")
      expect(updated.tickets[0].resolvedDate).not.toBeNull()
    })
  })

  describe("WebSocket Event Synchronization Handler", () => {
    test("should process room.cleaned websocket event and reset status", () => {
      const roomStore = useRoomStore.getState()
      roomStore.updateRoomStatus("R-101", "dirty")
      
      roomStore.handleWSRoomEvent("room.cleaned", { id: "R-101" })

      const updated = useRoomStore.getState()
      expect(updated.rooms[0].status).toBe("available")
    })

    test("should process inventory.reserved websocket event and decrement allotments", () => {
      const invStore = useInventoryStore.getState()
      invStore.handleWSInventoryEvent("inventory.reserved", { date: "2026-06-13", roomTypeId: "RT-DELUXE", quantity: 2 })

      const updated = useInventoryStore.getState()
      expect(updated.allotments[0].availableCount).toBe(8)
    })

    test("should process inventory.released websocket event and increment allotments", () => {
      const invStore = useInventoryStore.getState()
      invStore.setAllotment("2026-06-13", "RT-DELUXE", { availableCount: 5 })
      invStore.handleWSInventoryEvent("inventory.released", { date: "2026-06-13", roomTypeId: "RT-DELUXE", quantity: 1 })

      const updated = useInventoryStore.getState()
      expect(updated.allotments[0].availableCount).toBe(6)
    })
  })
})
