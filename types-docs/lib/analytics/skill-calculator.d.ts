import type { ExerciseStats, PersistedPracticeSession, PracticeSession } from '@/lib/domain/practice';
type AnyCompletedSession = PracticeSession | PersistedPracticeSession;
export interface SkillProgressTarget {
    intonationSkill: number;
    rhythmSkill: number;
    overallSkill: number;
}
export declare function calculateIntonationSkill(sessions: readonly AnyCompletedSession[]): number;
export declare function calculateRhythmSkill(sessions: readonly AnyCompletedSession[]): number;
export declare function calculateSkills<T extends SkillProgressTarget>(progress: T, sessions: readonly AnyCompletedSession[]): void;
export declare function updateExerciseStats(params: {
    exerciseStats: Record<string, ExerciseStats>;
    exerciseId: string;
    accuracy: number;
    durationMs: number;
    endTimeMs: number;
}): Record<string, ExerciseStats>;
export {};
