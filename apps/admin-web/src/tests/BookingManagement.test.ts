import { useBookingStore, Booking } from "../infrastructure/store/booking-store"
import { useBookingFilterStore } from "../infrastructure/store/booking-filter-store"
import { useCalendarStore } from "../infrastructure/store/calendar-store"

describe("Booking Management UI Core System Tests", () => {
  beforeEach(() => {
    // Reset booking list to mock baseline
    useBookingStore.setState({
      bookings: [
        {
          id: "B-1001",
          guestName: "Alice Smith",
          email: "alice@example.com",
          phone: "+1 555-0199",
          roomNumber: "101",
          roomType: "Deluxe Suite",
          checkIn: "2026-06-13",
          checkOut: "2026-06-15",
          status: "CONFIRMED",
          paymentStatus: "PAID",
          source: "DIRECT",
          totalAmount: 340,
          notes: "Requires high floor.",
          activityLog: []
        }
      ]
    })

    useBookingFilterStore.getState().resetFilters()
    useCalendarStore.getState().setViewMode("week")
    useCalendarStore.getState().setCurrentDate("2026-06-13")
  })

  describe("Booking Store State Operations", () => {
    test("should support adding a new booking reservation", () => {
      const store = useBookingStore.getState()
      const newB: Booking = {
        id: "B-1005",
        guestName: "Diana Prince",
        email: "diana@museum.org",
        phone: "+1 555-0188",
        roomNumber: "204",
        roomType: "Executive Room",
        checkIn: "2026-06-13",
        checkOut: "2026-06-14",
        status: "CONFIRMED",
        paymentStatus: "PAID",
        source: "DIRECT",
        totalAmount: 220,
        notes: "",
        activityLog: []
      }

      store.addBooking(newB)

      const updated = useBookingStore.getState()
      expect(updated.bookings.length).toBe(2)
      expect(updated.bookings[0].id).toBe("B-1005")
    })

    test("should update booking status to CHECKED_IN on checkInBooking action", () => {
      const store = useBookingStore.getState()
      store.checkInBooking("B-1001", "102")

      const updated = useBookingStore.getState()
      expect(updated.bookings[0].status).toBe("CHECKED_IN")
      expect(updated.bookings[0].roomNumber).toBe("102")
      expect(updated.bookings[0].activityLog.length).toBeGreaterThan(0)
    })

    test("should update booking status to CHECKED_OUT and pay invoices on checkOutBooking action", () => {
      const store = useBookingStore.getState()
      store.checkOutBooking("B-1001")

      const updated = useBookingStore.getState()
      expect(updated.bookings[0].status).toBe("CHECKED_OUT")
      expect(updated.bookings[0].paymentStatus).toBe("PAID")
    })

    test("should update booking status to CANCELLED on cancelBooking action", () => {
      const store = useBookingStore.getState()
      store.cancelBooking("B-1001")

      const updated = useBookingStore.getState()
      expect(updated.bookings[0].status).toBe("CANCELLED")
    })
  })

  describe("Booking Search & Parameter Filters", () => {
    test("should filter bookings by status selection parameters", () => {
      const filterStore = useBookingFilterStore.getState()
      filterStore.setStatus("CHECKED_IN")
      
      const activeFilters = useBookingFilterStore.getState().filters
      expect(activeFilters.status).toBe("CHECKED_IN")
    })

    test("should format query parameters string for routing URL syncs", () => {
      const filterStore = useBookingFilterStore.getState()
      filterStore.setSearch("Alice")
      filterStore.setStatus("CONFIRMED")
      filterStore.setPaymentStatus("PAID")

      const urlQuery = filterStore.getURLString()
      expect(urlQuery).toContain("search=Alice")
      expect(urlQuery).toContain("status=CONFIRMED")
      expect(urlQuery).toContain("paymentStatus=PAID")
    })
  })

  describe("Calendar Navigation Schedule Actions", () => {
    test("should navigate forward by 7 days in week view mode", () => {
      const cal = useCalendarStore.getState()
      expect(cal.currentDate).toBe("2026-06-13")

      cal.navigateNext()
      expect(useCalendarStore.getState().currentDate).toBe("2026-06-20")
    })

    test("should navigate backward by 1 day in day view mode", () => {
      const cal = useCalendarStore.getState()
      cal.setViewMode("day")

      cal.navigatePrev()
      expect(useCalendarStore.getState().currentDate).toBe("2026-06-12")
    })
  })

  describe("WebSocket Booking Event Synchronization Handler", () => {
    test("should parse booking.created websocket event and insert booking", () => {
      const store = useBookingStore.getState()
      const eventPayload = {
        id: "B-9900",
        guestName: "Peter Parker",
        email: "spidey@dailybugle.com",
        phone: "+1 555-0900",
        roomType: "Double Room",
        roomNumber: "403",
        checkIn: "2026-06-14",
        checkOut: "2026-06-16",
        paymentStatus: "UNPAID",
        totalAmount: 240
      }

      store.handleWSBookingEvent("booking.created", eventPayload)

      const updated = useBookingStore.getState()
      expect(updated.bookings.length).toBe(2)
      expect(updated.bookings[0].guestName).toBe("Peter Parker")
    })

    test("should parse booking.cancelled event and modify status to CANCELLED", () => {
      const store = useBookingStore.getState()
      store.handleWSBookingEvent("booking.cancelled", { id: "B-1001" })

      const updated = useBookingStore.getState()
      expect(updated.bookings[0].status).toBe("CANCELLED")
    })
  })
})
