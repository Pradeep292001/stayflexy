"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecommendationEngine = void 0;
class RecommendationEngine {
    generate(input) {
        const recommendations = [];
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        // Rule 1: High Occupancy -> Pricing Adjustment + Staffing
        if (input.occupancyRate >= 0.85) {
            recommendations.push({
                recommendationType: 'PRICING_ADJUSTMENT',
                recommendationPayload: {
                    suggestedAction: 'INCREASE_RATES',
                    percentage: 12,
                    reason: 'High occupancy detected'
                },
                confidenceScore: 0.92,
                explanation: `Projected occupancy is high (${Math.round(input.occupancyRate * 100)}%). Recommend increasing rates by 12% to maximize RevPAR.`,
                expiresAt: tomorrow,
            });
            recommendations.push({
                recommendationType: 'STAFFING_ADJUSTMENT',
                recommendationPayload: {
                    suggestedAction: 'INCREASE_HOUSEKEEPING',
                    additionalStaffNeeded: Math.max(1, Math.round(input.totalRooms / 20)),
                    reason: 'High occupancy requires extra cleanings'
                },
                confidenceScore: 0.88,
                explanation: `High occupancy of ${Math.round(input.occupancyRate * 100)}% will increase turnover strain. Recommend scheduling additional housekeeping staff.`,
                expiresAt: tomorrow,
            });
        }
        // Rule 2: Low Occupancy -> Occupancy Optimization + Upsell
        if (input.occupancyRate < 0.50) {
            recommendations.push({
                recommendationType: 'PRICING_ADJUSTMENT',
                recommendationPayload: {
                    suggestedAction: 'DECREASE_RATES',
                    percentage: 10,
                    reason: 'Low occupancy detected'
                },
                confidenceScore: 0.85,
                explanation: `Projected occupancy is low (${Math.round(input.occupancyRate * 100)}%). Recommend lowering rates by 10% to stimulate demand.`,
                expiresAt: tomorrow,
            });
            recommendations.push({
                recommendationType: 'UPSELL_OPPORTUNITY',
                recommendationPayload: {
                    suggestedAction: 'PROMOTE_EARLY_CHECKIN_LATE_CHECKOUT',
                    priceModifier: -25, // 25% discount on early/late fees
                    reason: 'Plenty of room availability'
                },
                confidenceScore: 0.80,
                explanation: `With ${input.availableRooms} vacant rooms, promoting early check-in or late check-out at a discount can drive ancillary revenue.`,
                expiresAt: tomorrow,
            });
        }
        // Rule 3: Maintenance Priority
        if (input.availableRooms < input.totalRooms * 0.1) {
            recommendations.push({
                recommendationType: 'MAINTENANCE_PRIORITY',
                recommendationPayload: {
                    suggestedAction: 'DEFER_NON_URGENT_MAINTENANCE',
                    reason: 'Low room availability'
                },
                confidenceScore: 0.75,
                explanation: `Hotel is near full capacity. Recommend deferring non-urgent room maintenance to keep maximum inventory sellable.`,
                expiresAt: tomorrow,
            });
        }
        else {
            recommendations.push({
                recommendationType: 'MAINTENANCE_PRIORITY',
                recommendationPayload: {
                    suggestedAction: 'SCHEDULE_DEEP_CLEANING',
                    reason: 'High availability permits room block off-line'
                },
                confidenceScore: 0.70,
                explanation: `Moderate availability allows deep-cleaning of older room blocks without impacting booking capacity.`,
                expiresAt: tomorrow,
            });
        }
        // Rule 4: Upsell Room Upgrade Promotion (General availability rule)
        if (input.availableRooms > 5) {
            recommendations.push({
                recommendationType: 'ROOM_UPGRADE',
                recommendationPayload: {
                    suggestedAction: 'UPSELL_SUITES_AT_CHECKIN',
                    upsellFee: Math.round(input.averageAdr * 0.2), // Upsell at 20% of ADR
                    reason: 'Suites inventory is open'
                },
                confidenceScore: 0.82,
                explanation: `Promote room upgrades to incoming guests at check-in for an additional $${Math.round(input.averageAdr * 0.2)} per night.`,
                expiresAt: tomorrow,
            });
        }
        return recommendations;
    }
}
exports.RecommendationEngine = RecommendationEngine;
//# sourceMappingURL=RecommendationEngine.js.map