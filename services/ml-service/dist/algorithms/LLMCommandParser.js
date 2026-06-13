"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LLMCommandParser = void 0;
class LLMCommandParser {
    parse(text) {
        const trimmed = text.trim();
        // Match Pattern 1: Get Forecast
        // e.g. "show occupancy forecast for next week" or "forecast for hotel-123"
        const forecastRegex = /(?:show|get)?\s*(?:occupancy|demand|revenue)?\s*forecast\s*(?:for|on)?\s*(.+)/i;
        const forecastMatch = forecastRegex.exec(trimmed);
        if (forecastMatch) {
            const target = forecastMatch[1]?.trim() ?? '';
            return {
                intent: 'GET_FORECAST',
                confidence: 0.90,
                params: {
                    target,
                    queryType: trimmed.toLowerCase().includes('occupancy') ? 'occupancy' : 'general',
                },
                rawText: text
            };
        }
        // Match Pattern 2: Create Booking
        // e.g. "book a deluxe room for John Doe from 2026-06-15 for 3 nights"
        const bookingRegex = /book\s+(?:a\s+)?([a-zA-Z0-9\s]+?)\s+room\s+(?:for|under)\s+([a-zA-Z\s]+?)\s+(?:from|starting)\s+([0-9\-\/]+)\s+for\s+([0-9]+)\s+night/i;
        const bookingMatch = bookingRegex.exec(trimmed);
        if (bookingMatch) {
            return {
                intent: 'CREATE_BOOKING',
                confidence: 0.95,
                params: {
                    roomType: bookingMatch[1]?.trim(),
                    guestName: bookingMatch[2]?.trim(),
                    checkInDate: bookingMatch[3]?.trim(),
                    nights: parseInt(bookingMatch[4] ?? '1', 10),
                },
                rawText: text
            };
        }
        // Match Pattern 3: Cancel Booking
        // e.g. "cancel booking BK-10023" or "cancel reservation 12345"
        const cancelRegex = /(?:cancel|remove)\s+(?:booking|reservation)\s+([a-zA-Z0-9\-]+)/i;
        const cancelMatch = cancelRegex.exec(trimmed);
        if (cancelMatch) {
            return {
                intent: 'CANCEL_BOOKING',
                confidence: 0.92,
                params: {
                    bookingNumber: cancelMatch[1]?.trim()
                },
                rawText: text
            };
        }
        // Default Fallback
        return {
            intent: 'UNKNOWN',
            confidence: 0.20,
            params: {},
            rawText: text
        };
    }
}
exports.LLMCommandParser = LLMCommandParser;
//# sourceMappingURL=LLMCommandParser.js.map