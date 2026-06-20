import { useGuestStore, Guest } from "../infrastructure/store/guest-store"
import { useGuestFilterStore } from "../infrastructure/store/guest-filter-store"
import { useLoyaltyStore } from "../infrastructure/store/loyalty-store"

describe("Guest Management UI Core CRM & Loyalty System Tests", () => {
  beforeEach(() => {
    // Reset guest store to mock baseline
    useGuestStore.setState({
      guests: [
        {
          id: "G-5001",
          name: "Alice Smith",
          email: "alice@example.com",
          phone: "+1 555-0199",
          nationality: "USA",
          documentType: "Passport",
          documentNumber: "US9876543",
          address: "123 Maple Street, New York, NY",
          loyaltyTier: "GOLD",
          visitFrequency: 4,
          isVip: true,
          isActive: true,
          preferences: ["High Floor", "Feather Pillows"],
          tags: ["Regular"],
          notes: "Morning newspaper preferred.",
          stayHistory: []
        }
      ],
      backupGuests: null
    })

    // Reset guest filter store
    useGuestFilterStore.getState().resetFilters()

    // Reset loyalty store to mock baseline
    useLoyaltyStore.setState({
      balances: [
        { guestId: "G-5001", pointsBalance: 2400, pointsEarned: 3400, pointsRedeemed: 1000 }
      ],
      transactions: [],
      backupState: null
    })
  })

  describe("Guest CRM Store State Operations", () => {
    test("should support adding a new guest profile", () => {
      const store = useGuestStore.getState()
      const newGuest: Guest = {
        id: "G-5005",
        name: "Peter Parker",
        email: "peter@dailybugle.com",
        phone: "+1 555-0900",
        nationality: "USA",
        documentType: "ID Card",
        documentNumber: "NY12345",
        address: "Queens, NY",
        loyaltyTier: "NONE",
        visitFrequency: 0,
        isVip: false,
        isActive: true,
        preferences: ["Desk workspace"],
        tags: ["Photographer"],
        notes: "Quiet rooms.",
        stayHistory: []
      }

      store.addGuest(newGuest)

      const updated = useGuestStore.getState()
      expect(updated.guests.length).toBe(2)
      expect(updated.guests[0].id).toBe("G-5005")
    })

    test("should support updating guest details", () => {
      const store = useGuestStore.getState()
      store.updateGuest("G-5001", {
        name: "Alice Johnson",
        loyaltyTier: "SILVER"
      })

      const updated = useGuestStore.getState()
      expect(updated.guests[0].name).toBe("Alice Johnson")
      expect(updated.guests[0].loyaltyTier).toBe("SILVER")
    })

    test("should support deleting guest profile", () => {
      const store = useGuestStore.getState()
      store.deleteGuest("G-5001")

      const updated = useGuestStore.getState()
      expect(updated.guests.length).toBe(0)
    })

    test("should increment visit frequency", () => {
      const store = useGuestStore.getState()
      store.incrementVisit("G-5001")

      const updated = useGuestStore.getState()
      expect(updated.guests[0].visitFrequency).toBe(5)
    })

    test("should execute optimistic rollback on failure", () => {
      const store = useGuestStore.getState()
      
      // Save current state as backup
      store.saveBackup()

      // Mutate state optimistically
      store.updateGuest("G-5001", { name: "Corrupted Name" })
      expect(useGuestStore.getState().guests[0].name).toBe("Corrupted Name")

      // Rollback due to mock operation failure
      store.rollback()
      expect(useGuestStore.getState().guests[0].name).toBe("Alice Smith")
    })
  })

  describe("Guest Search & Param Filters Store", () => {
    test("should correctly update filter criteria state parameters", () => {
      const filterStore = useGuestFilterStore.getState()
      filterStore.setSearch("Alice")
      filterStore.setVipStatus("VIP")
      filterStore.setLoyaltyTier("GOLD")
      filterStore.setNationality("USA")
      filterStore.setVisitFrequency("HIGH")
      filterStore.setActiveStatus("ACTIVE")

      const active = useGuestFilterStore.getState().filters
      expect(active.search).toBe("Alice")
      expect(active.vipStatus).toBe("VIP")
      expect(active.loyaltyTier).toBe("GOLD")
      expect(active.nationality).toBe("USA")
      expect(active.visitFrequency).toBe("HIGH")
      expect(active.activeStatus).toBe("ACTIVE")
    })

    test("should reset filters to default parameters", () => {
      const filterStore = useGuestFilterStore.getState()
      filterStore.setSearch("Alice")
      filterStore.resetFilters()

      expect(useGuestFilterStore.getState().filters.search).toBe("")
    })
  })

  describe("Loyalty & Club Rewards Store Operations", () => {
    test("should initialize a new loyalty balance for a guest", () => {
      const store = useLoyaltyStore.getState()
      store.createBalance("G-5005")

      const updated = useLoyaltyStore.getState()
      const balance = updated.balances.find(b => b.guestId === "G-5005")
      expect(balance).toBeDefined()
      expect(balance?.pointsBalance).toBe(0)
    })

    test("should earn loyalty points and log transaction", () => {
      const store = useLoyaltyStore.getState()
      store.addTransaction({
        id: "TX-9005",
        guestId: "G-5001",
        type: "earn",
        points: 500,
        description: "Checked in early promotion bonus",
        date: "2026-06-13 18:00"
      })

      const updated = useLoyaltyStore.getState()
      const balance = updated.balances.find(b => b.guestId === "G-5001")
      expect(balance?.pointsBalance).toBe(2900) // 2400 + 500
      expect(balance?.pointsEarned).toBe(3900) // 3400 + 500
      expect(updated.transactions.length).toBe(1)
      expect(updated.transactions[0].id).toBe("TX-9005")
    })

    test("should redeem loyalty points and log transaction", () => {
      const store = useLoyaltyStore.getState()
      store.addTransaction({
        id: "TX-9006",
        guestId: "G-5001",
        type: "redeem",
        points: 1000,
        description: "Redeemed room upgrade voucher",
        date: "2026-06-13 18:30"
      })

      const updated = useLoyaltyStore.getState()
      const balance = updated.balances.find(b => b.guestId === "G-5001")
      expect(balance?.pointsBalance).toBe(1400) // 2400 - 1000
      expect(balance?.pointsRedeemed).toBe(2000) // 1000 + 1000
    })

    test("should support optimistic rollback on loyalty update failure", () => {
      const store = useLoyaltyStore.getState()
      
      store.saveBackup()
      store.addTransaction({
        id: "TX-temp",
        guestId: "G-5001",
        type: "earn",
        points: 1000,
        description: "Temporary event",
        date: "2026"
      })

      expect(useLoyaltyStore.getState().balances[0].pointsBalance).toBe(3400)

      store.rollback()
      expect(useLoyaltyStore.getState().balances[0].pointsBalance).toBe(2400)
    })
  })

  describe("WebSocket CRM & Loyalty Event Receivers", () => {
    test("should handle WS guest.created event", () => {
      const store = useGuestStore.getState()
      const payload = {
        id: "G-9999",
        name: "Tony Stark",
        email: "tony@stark.com",
        loyaltyTier: "GOLD"
      }

      store.handleWSGuestEvent("guest.created", payload)

      const updated = useGuestStore.getState()
      expect(updated.guests.length).toBe(2)
      expect(updated.guests[0].name).toBe("Tony Stark")
    })

    test("should handle WS guest.updated event", () => {
      const store = useGuestStore.getState()
      const payload = {
        id: "G-5001",
        name: "Alice Smith Modified"
      }

      store.handleWSGuestEvent("guest.updated", payload)

      const updated = useGuestStore.getState()
      expect(updated.guests[0].name).toBe("Alice Smith Modified")
    })

    test("should handle WS guest.checked_in event by incrementing visit count", () => {
      const store = useGuestStore.getState()
      
      store.handleWSGuestEvent("guest.checked_in", { id: "G-5001" })

      const updated = useGuestStore.getState()
      expect(updated.guests[0].visitFrequency).toBe(5)
    })

    test("should handle WS loyalty.updated event and log transactional records", () => {
      const store = useLoyaltyStore.getState()
      const payload = {
        guestId: "G-5001",
        points: 200,
        type: "earn",
        description: "Event Earn points"
      }

      store.handleWSLoyaltyEvent("loyalty.updated", payload)

      const updated = useLoyaltyStore.getState()
      const balance = updated.balances.find(b => b.guestId === "G-5001")
      expect(balance?.pointsBalance).toBe(2600)
    })
  })
})
