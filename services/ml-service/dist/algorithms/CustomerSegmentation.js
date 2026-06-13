"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomerSegmentation = void 0;
class CustomerSegmentation {
    segment(input) {
        const totalReservations = input.bookingCount + input.cancellationCount;
        // Rule 1: High cancellation risk
        if (totalReservations > 2 && (input.cancellationCount / totalReservations) >= 0.4) {
            return {
                guestId: input.guestId,
                segment: 'RISKY',
                confidenceScore: 0.85,
                explanation: `Cancellation ratio is high (${Math.round((input.cancellationCount / totalReservations) * 100)}%). Customer has a pattern of cancelling bookings.`,
            };
        }
        // Rule 2: VIP Tier (Frequent guest, high spender)
        if (input.bookingCount >= 8 && input.totalSpend >= 1500) {
            return {
                guestId: input.guestId,
                segment: 'VIP',
                confidenceScore: 0.95,
                explanation: `Frequent visitor (${input.bookingCount} stays) with high overall value ($${input.totalSpend}). Eligible for VIP amenities and custom offers.`,
            };
        }
        // Rule 3: Loyal Tier (Frequent guest)
        if (input.bookingCount >= 3) {
            return {
                guestId: input.guestId,
                segment: 'LOYAL',
                confidenceScore: 0.88,
                explanation: `Returning customer with ${input.bookingCount} completed bookings. Target for loyalty discounts.`,
            };
        }
        // Default: Standard
        return {
            guestId: input.guestId,
            segment: 'STANDARD',
            confidenceScore: 0.75,
            explanation: 'First-time or occasional guest. Standard marketing and pricing apply.',
        };
    }
}
exports.CustomerSegmentation = CustomerSegmentation;
//# sourceMappingURL=CustomerSegmentation.js.map