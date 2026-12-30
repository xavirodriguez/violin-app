import React from 'react';
import { ScoreViewPort } from '@/lib/ports/score-view.port';
export type LivePitchHintStatus = 'idle' | 'in-tune' | 'flat' | 'sharp' | 'wrong';
export interface Annotation {
    fingerNumber?: 0 | 1 | 2 | 3 | 4;
    bowDirection?: 'up' | 'down';
    warningFlag?: boolean;
}
interface SheetMusicAnnotationsProps {
    annotations: Record<number, Annotation>;
    currentNoteIndex: number;
    scoreView: ScoreViewPort;
    containerRef: React.RefObject<HTMLDivElement | null>;
    livePitchStatus?: LivePitchHintStatus;
    centsOff?: number;
}
/**
 * Overlay component that renders pedagogical annotations directly over the sheet music staff
 * using GPU-composited `transform: translate3d(...)` positioning.
 */
export declare function SheetMusicAnnotations({ annotations, currentNoteIndex, scoreView, containerRef, livePitchStatus, centsOff, }: SheetMusicAnnotationsProps): import("react/jsx-runtime").JSX.Element;
export {};
