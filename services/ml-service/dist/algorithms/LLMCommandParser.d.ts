export interface ParsedCommand {
    intent: 'GET_FORECAST' | 'CREATE_BOOKING' | 'CANCEL_BOOKING' | 'UNKNOWN';
    confidence: number;
    params: Record<string, any>;
    rawText: string;
}
export declare class LLMCommandParser {
    parse(text: string): ParsedCommand;
}
