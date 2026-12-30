import { type PlaybackMode } from '../sequence-player';
import type { Exercise } from '../domain/exercise';
/**
 * Centralized audio player service for single tones and full exercise reference playback.
 */
declare class AudioPlayerService {
    private adapter;
    private sequencePlayer;
    private getAdapter;
    playNote(frequency: number, durationMs?: number): Promise<void>;
    playExerciseSequence(exercise: Exercise, options?: {
        bpm?: number;
        mode?: PlaybackMode;
        onNoteStart?: (noteIndex: number) => void;
    }): Promise<void>;
    stopAll(): void;
}
export declare const audioPlayerService: AudioPlayerService;
export {};
