export type AnomalyType = 'SUSPICIOUS_BOOKING' | 'PAYMENT_ANOMALY' | 'UNUSUAL_CANCELLATION' | 'INVENTORY_MISMATCH' | 'PRICING_OUTLIER' | 'OTA_SYNC_FAILURE' | 'OPERATIONAL_DELAY';
export interface AnomalyInput {
    hotelId: string;
    organizationId: string;
    eventType: string;
    payload: any;
}
export interface AnomalyResult {
    isAnomaly: boolean;
    anomalyType: AnomalyType;
    riskScore: number;
    explanation: string;
    details: any;
}
export declare class AnomalyDetector {
    detect(input: AnomalyInput): AnomalyResult;
    private calculateLeadTime;
}
