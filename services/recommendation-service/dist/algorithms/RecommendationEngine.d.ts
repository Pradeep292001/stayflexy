export type RecommendationType = 'ROOM_UPGRADE' | 'PRICING_ADJUSTMENT' | 'OCCUPANCY_OPTIMIZATION' | 'OTA_PERFORMANCE' | 'STAFFING_ADJUSTMENT' | 'MAINTENANCE_PRIORITY' | 'UPSELL_OPPORTUNITY';
export type RecommendationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'APPLIED';
export interface RecommendationInput {
    hotelId: string;
    organizationId: string;
    occupancyRate: number;
    averageAdr: number;
    availableRooms: number;
    totalRooms: number;
}
export interface RecommendationOutput {
    recommendationType: RecommendationType;
    recommendationPayload: any;
    confidenceScore: number;
    explanation: string;
    expiresAt: Date;
}
export declare class RecommendationEngine {
    generate(input: RecommendationInput): RecommendationOutput[];
}
