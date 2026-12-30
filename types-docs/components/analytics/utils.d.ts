import { PracticeSession } from '@/lib/domain/practice';
export declare function formatTime(seconds: number, locale?: string): string;
export declare function getLast7DaysData(sessions: PracticeSession[], locale?: string): {
    day: string;
    minutes: number;
}[];
interface DailyStatsParams {
    sessions: PracticeSession[];
    dayOffset: number;
    locale?: string;
}
export declare function getDailyStats(params: DailyStatsParams): {
    day: string;
    minutes: number;
};
export declare function getDayName(date: Date, locale?: string): string;
export declare function filterSessionsByDate(sessions: PracticeSession[], date: Date): import("@/lib/domain/practice").CompletedPracticeSession[];
export declare function calculateTotalMinutes(sessions: PracticeSession[]): number;
export declare function getHeatmapData(lastSession: PracticeSession | undefined): {
    noteIndex: number;
    targetPitch: string;
    accuracy: number;
    cents: number;
}[];
export {};
