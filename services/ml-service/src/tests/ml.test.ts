import { CustomerSegmentation } from '../algorithms/CustomerSegmentation'
import { AnomalyDetector } from '../algorithms/AnomalyDetector'
import { LLMCommandParser } from '../algorithms/LLMCommandParser'

describe('ML Service Algorithms', () => {
  describe('CustomerSegmentation', () => {
    const segmentation = new CustomerSegmentation()

    it('should classify risky guests with high cancellation rates', () => {
      const result = segmentation.segment({
        guestId: 'guest-1',
        organizationId: 'org-1',
        bookingCount: 2,
        totalSpend: 300,
        cancellationCount: 3, // 3 / 5 = 60% cancellations
      })
      expect(result.segment).toBe('RISKY')
      expect(result.confidenceScore).toBe(0.85)
    })

    it('should classify high spending frequent guests as VIP', () => {
      const result = segmentation.segment({
        guestId: 'guest-2',
        organizationId: 'org-1',
        bookingCount: 10,
        totalSpend: 2000,
        cancellationCount: 0,
      })
      expect(result.segment).toBe('VIP')
    })
  })

  describe('AnomalyDetector', () => {
    const detector = new AnomalyDetector()

    it('should flag large value bookings made last minute as suspicious', () => {
      const result = detector.detect({
        hotelId: 'hotel-1',
        organizationId: 'org-1',
        eventType: 'booking.created',
        payload: {
          createdAt: new Date().toISOString(),
          checkInDate: new Date().toISOString(), // 0 days lead time
          totalAmount: 5000,
        }
      })
      expect(result.isAnomaly).toBe(true)
      expect(result.anomalyType).toBe('SUSPICIOUS_BOOKING')
      expect(result.riskScore).toBeGreaterThanOrEqual(0.7)
    })

    it('should flag large card-not-present payments as payment anomalies', () => {
      const result = detector.detect({
        hotelId: 'hotel-1',
        organizationId: 'org-1',
        eventType: 'payment.completed',
        payload: {
          amount: 15000,
          isCardPresent: false,
        }
      })
      expect(result.isAnomaly).toBe(true)
      expect(result.anomalyType).toBe('PAYMENT_ANOMALY')
    })
  })

  describe('LLMCommandParser', () => {
    const parser = new LLMCommandParser()

    it('should parse forecast requests', () => {
      const result = parser.parse('show occupancy forecast for tomorrow')
      expect(result.intent).toBe('GET_FORECAST')
      expect(result.params.target).toBe('tomorrow')
      expect(result.params.queryType).toBe('occupancy')
    })

    it('should parse cancel requests', () => {
      const result = parser.parse('cancel booking BK-9999')
      expect(result.intent).toBe('CANCEL_BOOKING')
      expect(result.params.bookingNumber).toBe('BK-9999')
    })
  })
})
