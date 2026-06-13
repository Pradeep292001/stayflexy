export type CustomerSegment = 'VIP' | 'LOYAL' | 'STANDARD' | 'RISKY';
export interface GuestProfileInput {
    guestId: string;
    organizationId: string;
    bookingCount: number;
    totalSpend: number;
    cancellationCount: number;
}
export interface SegmentationResult {
    guestId: string;
    segment: CustomerSegment;
    confidenceScore: number;
    explanation: string;
}
export declare class CustomerSegmentation {
    segment(input: GuestProfileInput): SegmentationResult;
}
