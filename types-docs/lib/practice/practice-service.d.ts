import { PracticeEvent } from '../practice-core';
import { PracticeState } from '../domain/practice';
/**
 * Minimal store access interface required by {@link PracticeService}.
 * Decouples the domain/application audio loop from Zustand UI stores.
 */
export interface PracticeStorePort {
    practiceState: PracticeState | undefined;
    requiredHoldTime: number;
    centsTolerance?: number;
    detectionThreshold?: number;
    onPitchUpdate?: (pitchHz: number, confidence: number) => void;
    internalUpdate: (event: PracticeEvent) => void;
}
/**
 * PracticeService
 *
 * Manages the real-time audio loop for the practice session and evaluates
 * intonation, hold duration, and violin technique metrics without coupling to UI stores.
 */
export declare class PracticeService {
    private rafId;
    private detector;
    private readonly techniqueAgent;
    private buffer;
    private holdStartTime;
    private consecutiveMisses;
    private readonly MAX_MISSES;
    private lastUpdateTime;
    private readonly UPDATE_INTERVAL_MS;
    private cachedTargetPitch;
    private cachedIndex;
    private cachedExerciseId;
    private noteFrames;
    private noteDetections;
    private getStore;
    /**
     * Starts the audio processing loop.
     *
     * @param getStore - Accessor returning the current practice store state and callbacks.
     */
    start(getStore?: () => PracticeStorePort): void;
    /**
     * Stops the audio processing loop.
     */
    stop(): void;
    private loop;
    private processDetectionResult;
    private handlePitchDetected;
    private recordNoteFrame;
    private updateTargetCache;
    private handleCorrectNote;
    private handleMiss;
}
export declare const practiceService: PracticeService;
