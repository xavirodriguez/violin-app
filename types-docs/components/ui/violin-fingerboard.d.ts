/**
 * ViolinFingerboard
 * A responsive visual representation of a violin fingerboard using HTML5 Canvas.
 * Provides real-time feedback on finger placement for both target and detected notes.
 */
export interface ViolinFingerboardProps {
    targetNote: string | undefined;
    detectedPitchName: string | undefined;
    centsDeviation: number | undefined;
    centsTolerance?: number;
    isInTune?: boolean;
}
export declare function ViolinFingerboard({ targetNote, detectedPitchName, centsDeviation, centsTolerance, isInTune, }: ViolinFingerboardProps): import("react/jsx-runtime").JSX.Element;
