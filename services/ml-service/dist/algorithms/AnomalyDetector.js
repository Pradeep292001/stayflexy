"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnomalyDetector = void 0;
class AnomalyDetector {
    detect(input) {
        const { eventType, payload } = input;
        // Check 1: Suspicious Booking Event
        if (eventType === 'booking.created' || eventType === 'booking.confirmed') {
            const leadTime = this.calculateLeadTime(payload.createdAt, payload.checkInDate);
            const totalAmount = Number(payload.totalAmount ?? 0);
            // Rule: Extremely high value last-minute bookings from anonymous sources
            if (leadTime <= 1 && totalAmount >= 3000) {
                return {
                    isAnomaly: true,
                    anomalyType: 'SUSPICIOUS_BOOKING',
                    riskScore: 0.88,
                    explanation: `High value booking ($${totalAmount}) created last-minute (lead time ${leadTime} days). Possible fraud risk.`,
                    details: { leadTime, totalAmount }
                };
            }
            // Rule: Booking source OTA with unusually large room counts or discounts
            const source = payload.source;
            const discount = Number(payload.discountAmount ?? 0);
            if (source === 'OTA' && discount > totalAmount * 0.5) {
                return {
                    isAnomaly: true,
                    anomalyType: 'PRICING_OUTLIER',
                    riskScore: 0.72,
                    explanation: `Booking discount of $${discount} exceeds 50% of the total booking cost. Verify OTA channel discount mapping.`,
                    details: { discount, totalAmount }
                };
            }
        }
        // Check 2: Payment Anomaly
        if (eventType === 'payment.completed') {
            const amount = Number(payload.amount ?? 0);
            const isCardPresent = payload.isCardPresent;
            if (amount > 10000 && isCardPresent === false) {
                return {
                    isAnomaly: true,
                    anomalyType: 'PAYMENT_ANOMALY',
                    riskScore: 0.82,
                    explanation: `Card-not-present transaction of large amount ($${amount}) detected. Recommended manual verification.`,
                    details: { amount, isCardPresent }
                };
            }
        }
        // Default: Normal activity
        return {
            isAnomaly: false,
            anomalyType: 'SUSPICIOUS_BOOKING', // default type
            riskScore: 0.10,
            explanation: 'Behavior falls within normal operational baseline.',
            details: {}
        };
    }
    calculateLeadTime(created, checkIn) {
        try {
            const createdDate = new Date(created);
            const checkInDate = new Date(checkIn);
            const diffMs = checkInDate.getTime() - createdDate.getTime();
            const diffDays = diffMs / (1000 * 60 * 60 * 24);
            return Math.max(0, Math.round(diffDays));
        }
        catch {
            return 5; // safe fallback
        }
    }
}
exports.AnomalyDetector = AnomalyDetector;
//# sourceMappingURL=AnomalyDetector.js.map