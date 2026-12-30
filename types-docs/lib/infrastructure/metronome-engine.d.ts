export interface MetronomeEvent {
    beat: number;
    time: number;
}
/**
 * Unified high-precision metronome engine using the Web Audio API lookahead scheduler.
 */
export declare class MetronomeEngine {
    private nextTickTime;
    private bpm;
    private isRunning;
    private timerId;
    private visualTimers;
    private beatCounter;
    private readonly lookaheadMs;
    private readonly scheduleAheadSec;
    private onTick?;
    constructor(onTick?: (event: MetronomeEvent) => void);
    setOnTick(onTick?: (event: MetronomeEvent) => void): void;
    start(bpm?: number): void;
    stop(): void;
    setTempo(bpm: number): void;
    getBpm(): number;
    isActive(): boolean;
    private scheduler;
    private advanceTick;
    private scheduleTick;
}
