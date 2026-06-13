import { RecommendationEngine } from '../algorithms/RecommendationEngine'

describe('RecommendationEngine', () => {
  const engine = new RecommendationEngine()

  it('should generate low occupancy recommendations when occupancy is under 50%', () => {
    const recommendations = engine.generate({
      hotelId: 'hotel-123',
      organizationId: 'org-123',
      occupancyRate: 0.35,
      averageAdr: 120,
      availableRooms: 65,
      totalRooms: 100,
    })

    expect(recommendations.some(r => r.recommendationType === 'PRICING_ADJUSTMENT')).toBe(true)
    const pricingAdjust = recommendations.find(r => r.recommendationType === 'PRICING_ADJUSTMENT')
    expect(pricingAdjust?.recommendationPayload.suggestedAction).toBe('DECREASE_RATES')
    expect(recommendations.some(r => r.recommendationType === 'UPSELL_OPPORTUNITY')).toBe(true)
  })

  it('should generate high occupancy recommendations when occupancy is over 85%', () => {
    const recommendations = engine.generate({
      hotelId: 'hotel-123',
      organizationId: 'org-123',
      occupancyRate: 0.90,
      averageAdr: 150,
      availableRooms: 10,
      totalRooms: 100,
    })

    expect(recommendations.some(r => r.recommendationType === 'PRICING_ADJUSTMENT')).toBe(true)
    const pricingAdjust = recommendations.find(r => r.recommendationType === 'PRICING_ADJUSTMENT')
    expect(pricingAdjust?.recommendationPayload.suggestedAction).toBe('INCREASE_RATES')
    expect(recommendations.some(r => r.recommendationType === 'STAFFING_ADJUSTMENT')).toBe(true)
  })
})
