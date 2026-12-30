/**
 * PracticeStore
 *
 * Orchestrates the practice session lifecycle, audio device binding, and analytics recording.
 */
import { type PracticeState, type PracticeEvent } from '@/lib/practice-core';
import { type PracticeUIEvent, type LoopRegion } from '@/lib/domain/practice';
import { AppError } from '@/lib/errors/app-error';
import type { Exercise } from '@/lib/domain/exercise';
import { type FeedbackLevel } from '@/lib/user-preferences';
export interface PracticeStore {
    status: 'idle' | 'ready' | 'active' | 'error';
    exercise: Exercise | undefined;
    practiceState: PracticeState | undefined;
    error: AppError | undefined;
    analyser: AnalyserNode | undefined;
    sessionToken: string | undefined;
    countdown: number | null;
    autoStartEnabled: boolean;
    tempoConfig: {
        bpm: number;
        scale: number;
    };
    loopRegion: LoopRegion | undefined;
    requiredHoldTime: number;
    loadExercise: (exercise: Exercise) => void;
    initialize: () => void;
    start: () => Promise<void>;
    startWithCountdown: (seconds?: number) => Promise<void>;
    cancelCountdown: () => Promise<void>;
    stop: () => Promise<void>;
    reset: () => void;
    internalUpdate: (event: PracticeEvent) => void;
    dispatch: (event: PracticeUIEvent) => void;
    setLoopRegion: (region: LoopRegion | undefined) => void;
    setTempoConfig: (config: {
        bpm: number;
        scale: number;
    }) => void;
    setCountdown: (val: number | null) => void;
    playNote: (frequencyOrUrl: number | string) => void;
    playReference: () => Promise<void>;
    toggleMetronome: () => void;
}
/**
 * Creates a "safe" version of the Zustand `set` function that only applies
 * updates if the session token at the time of the update matches the current token.
 */
export declare function createSafeSet(params: {
    set: (partial: Partial<PracticeStore>) => void;
    get: () => PracticeStore;
    currentToken: string | undefined;
}): (partial: Partial<PracticeStore>) => void;
export declare const usePracticeStore: import("zustand").UseBoundStore<import("zustand").StoreApi<PracticeStore>>;
export declare const useDerivedPracticeState: () => {
    status: string;
    progress: number;
    currentNoteIndex: number;
    totalNotes: number;
    targetNote: undefined;
    targetPitchName: undefined;
    lastDetectedNote: undefined;
} | {
    status: import("@/lib/domain/practice").PracticeStatus;
    progress: number;
    currentNoteIndex: number;
    totalNotes: number;
    targetNote: import("@/lib/practice-core").TargetNote;
    targetPitchName: string | undefined;
    lastDetectedNote: import("@/lib/practice-core").DetectedNote;
};
/**
 * Calculates the allowed cents deviation based on the user's persisted intonation skill.
 *
 * @remarks
 * Uses a linear mapping from skill (0-100) to tolerance (35-10 cents),
 * enforcing a floor of 15 cents.
 */
export declare function calculateCentsTolerance(skillOverride?: number): number;
/**
 * Combines skill-derived cents tolerance with the user's chosen pedagogical feedback level.
 */
export declare function getEffectiveCentsTolerance(feedbackLevel?: FeedbackLevel, skillOverride?: number): number;
