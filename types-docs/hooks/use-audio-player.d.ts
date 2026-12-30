/**
 * Hook for accessing the audio player.
 */
export declare function useAudioPlayer(): {
    playNote: (frequency: number, durationMs: number, volume?: number) => Promise<void>;
    stopAll: () => void | undefined;
    cleanup: () => Promise<void | undefined>;
};
