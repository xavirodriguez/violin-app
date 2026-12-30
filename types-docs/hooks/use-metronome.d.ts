export declare function useMetronome(onBeat?: () => void): {
    toggle: (bpm?: number) => Promise<void>;
    setBpm: (bpm: number) => void;
    isActive: () => boolean;
};
