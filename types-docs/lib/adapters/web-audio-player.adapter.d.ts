import { AudioPlayerPort } from '../ports/audio-player.port';
/**
 * Adapter for the Web Audio API to handle audio playback.
 *
 * @remarks
 * Implements a simple synthesizer using oscillators for note playback.
 * This can be expanded later to use real violin samples.
 *
 * @public
 */
export declare class WebAudioPlayerAdapter implements AudioPlayerPort {
    private context;
    private masterGain;
    private activeNodes;
    constructor(context: AudioContext);
    playNote(frequency: number, durationMs: number, volume?: number): Promise<void>;
    stopAll(): void;
    cleanup(): Promise<void>;
}
