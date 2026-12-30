import type { NoteResult, PersistedPracticeSession, PracticeSession } from '@/lib/domain/practice';
export declare const DAY_MS = 86400000;
type SessionTimeCarrier = Pick<PracticeSession | PersistedPracticeSession, 'endTimeMs'>;
type SessionMetricCarrier = Pick<PracticeSession | PersistedPracticeSession, 'durationMs' | 'accuracy'>;
export interface StreakProgressTarget {
    currentStreak: number;
    longestStreak: number;
}
/**
 * Normalizes a Unix timestamp (ms) to local midnight (00:00:00.000).
 */
export declare function startOfDayMs(ms: number): number;
export declare function calculateStreakUpdates(lastDayMs: number, nowMs?: number): {
    shouldReset: boolean;
    shouldIncrement: boolean;
};
/**
 * Updates daily streak metrics given the sessions recorded BEFORE the newly completed session.
 */
export declare function updateStreak<T extends StreakProgressTarget>(progress: T, priorSessions: readonly SessionTimeCarrier[], nowMs?: number): void;
export declare function calculatePracticeDays(sessions: readonly SessionTimeCarrier[]): number;
export declare function calculateDailyMetrics(sessions: readonly SessionMetricCarrier[]): {
    duration: number;
    accuracy: number;
    sessionsCount: number;
};
export declare function calculateSessionSummary(noteResults: readonly NoteResult[]): {
    accuracy: number;
    averageCents: number;
    bestNote: string | undefined;
    weakestNote: string | undefined;
};
export {};
