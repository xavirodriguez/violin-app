/**
 * Audio Domain
 *
 * Defines the types for the exercise audio reference mappings and metronome.
 */
export interface ExerciseAudioMap {
    exerciseId: string;
    audioUrl: string;
    noteTimestamps: NoteTimestamp[];
}
export interface NoteTimestamp {
    noteIndex: number;
    startMs: number;
    endMs: number;
    pitch: string;
    sampleUrl?: string;
}
/**
 * Configuration for the metronome.
 */
export interface MetronomeConfig {
    bpm: number;
    active: boolean;
    soundType: 'wood' | 'hihat' | 'classic' | 'silent';
    tempoMultiplier: number;
}
