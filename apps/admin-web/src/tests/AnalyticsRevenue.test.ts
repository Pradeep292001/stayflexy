import { useAnalyticsStore, KPIStats } from "../infrastructure/store/analytics-store"
import { useRevenueStore, PriceRecommendation } from "../infrastructure/store/revenue-store"
import { useForecastStore } from "../infrastructure/store/forecast-store"

describe("Analytics & Revenue Management Core UI System Tests", () => {
  beforeEach(() => {
    // Reset Analytics store baseline
    useAnalyticsStore.setState({
      kpis: {
        occupancy: 75,
        adr: 150,
        revpar: 112.5,
        revenueToday: 3000,
        revenueThisMonth: 90000,
        bookingsToday: 20,
        cancellations: 2,
        averageStayLength: 2.2
      },
      revenueTrend: [
        { date: "Mon", revenue: 3000, bookings: 20 }
      ],
      occupancyTrend: [
        { date: "Mon", occupancy: 75 }
      ],
      channelDistribution: [
        { channel: "Direct Website", value: 50, revenue: 45000 }
      ],
      backupState: null
    })

    // Reset Revenue store baseline
    useRevenueStore.setState({
      competitorRates: [
        { hotelName: "Grand Plaza Hotel", standardRate: 165, deluxeRate: 220, suiteRate: 380 }
      ],
      recommendations: [
        {
          id: "REC-901",
          roomTypeId: "RT-DELUXE",
          roomTypeName: "Deluxe Suite",
          currentRate: 170,
          recommendedRate: 195,
          reason: "Competitor rates up 12% and weekend occupancy forecasted at 94%.",
          confidenceScore: 92,
          applied: false
        }
      ],
      pricingHistory: [],
      backupState: null
    })

    // Reset Forecast store baseline
    useForecastStore.setState({
      forecasts: [
        { date: "Jun 15", predictedRevenue: 5200, predictedOccupancy: 82, predictedBookings: 35, confidenceInterval: { min: 78, max: 86 } }
      ],
      backupForecasts: null
    })
  })

  describe("Analytics Store State Operations", () => {
    test("should update core KPI stats parameters", () => {
      const store = useAnalyticsStore.getState()
      store.updateKPIs({ occupancy: 80, revpar: 120 })

      const updated = useAnalyticsStore.getState()
      expect(updated.kpis.occupancy).toBe(80)
      expect(updated.kpis.revpar).toBe(120)
    })

    test("should execute optimistic rollbacks on analytics mutations failures", () => {
      const store = useAnalyticsStore.getState()
      store.saveBackup()

      store.updateKPIs({ occupancy: 100 })
      expect(useAnalyticsStore.getState().kpis.occupancy).toBe(100)

      store.rollback()
      expect(useAnalyticsStore.getState().kpis.occupancy).toBe(75)
    })
  })

  describe("Revenue Store State Operations", () => {
    test("should apply AI pricing recommendations and update history logs", () => {
      const store = useRevenueStore.getState()
      store.applyRecommendation("REC-901")

      const updated = useRevenueStore.getState()
      expect(updated.recommendations[0].applied).toBe(true)
      expect(updated.pricingHistory.length).toBe(1)
      expect(updated.pricingHistory[0].roomTypeName).toBe("Deluxe Suite")
    })

    test("should dismiss pricing recommendations", () => {
      const store = useRevenueStore.getState()
      store.dismissRecommendation("REC-901")

      const updated = useRevenueStore.getState()
      expect(updated.recommendations.length).toBe(0)
    })
  })

  describe("Forecast Store State Operations", () => {
    test("should update forecasted occupancy models", () => {
      const store = useForecastStore.getState()
      store.updateForecasts([
        { date: "Jun 30", predictedRevenue: 10000, predictedOccupancy: 95, predictedBookings: 50, confidenceInterval: { min: 90, max: 100 } }
      ])

      const updated = useForecastStore.getState()
      expect(updated.forecasts.length).toBe(1)
      expect(updated.forecasts[0].date).toBe("Jun 30")
    })
  })

  describe("WebSocket Analytics & Pricing Event Handlers", () => {
    test("should handle WS analytics.updated event and rewrite KPIs", () => {
      const store = useAnalyticsStore.getState()
      const payload = {
        kpis: { occupancy: 88, adr: 160 },
        revenueTrend: [{ date: "Tue", revenue: 5000, bookings: 30 }]
      }

      store.handleWSAnalyticsEvent("analytics.updated", payload)

      const updated = useAnalyticsStore.getState()
      expect(updated.kpis.occupancy).toBe(88)
      expect(updated.kpis.adr).toBe(160)
      expect(updated.revenueTrend.length).toBe(1)
    })

    test("should handle WS booking.created and increase today's totals", () => {
      const store = useAnalyticsStore.getState()
      store.handleWSAnalyticsEvent("booking.created", { totalAmount: 200 })

      const updated = useAnalyticsStore.getState()
      expect(updated.kpis.bookingsToday).toBe(21)
      expect(updated.kpis.revenueToday).toBe(3200)
    })

    test("should handle WS booking.cancelled and increment cancellation counter", () => {
      const store = useAnalyticsStore.getState()
      store.handleWSAnalyticsEvent("booking.cancelled", {})

      const updated = useAnalyticsStore.getState()
      expect(updated.kpis.cancellations).toBe(3)
    })

    test("should handle WS payment.completed and increment revenues sums", () => {
      const store = useAnalyticsStore.getState()
      store.handleWSAnalyticsEvent("payment.completed", { amount: 500 })

      const updated = useAnalyticsStore.getState()
      expect(updated.kpis.revenueToday).toBe(3500)
      expect(updated.kpis.revenueThisMonth).toBe(90500)
    })

    test("should handle WS pricing.updated and append new recommendations", () => {
      const store = useRevenueStore.getState()
      const payload = {
        id: "REC-999",
        roomTypeId: "RT-SINGLE",
        roomTypeName: "Single Room",
        currentRate: 90,
        recommendedRate: 105,
        reason: "Competitor spike.",
        confidenceScore: 90
      }

      store.handleWSPricingEvent("pricing.updated", payload)

      const updated = useRevenueStore.getState()
      expect(updated.recommendations.length).toBe(2)
      expect(updated.recommendations[0].id).toBe("REC-999")
    })
  })
})
