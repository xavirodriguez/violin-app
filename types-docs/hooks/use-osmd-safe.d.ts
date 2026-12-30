/**
 * useOSMDSafe
 * A custom React hook for safely initializing and managing OpenSheetMusicDisplay (OSMD) instances.
 */
import { IOSMDOptions } from 'opensheetmusicdisplay';
import { ScoreViewPort } from '@/lib/ports/score-view.port';
/**
 * Hook for safely managing OpenSheetMusicDisplay (OSMD) instances in a React lifecycle.
 */
export declare function useOSMDSafe(musicXML: string, options?: IOSMDOptions): {
    isReady: boolean;
    error: string | undefined;
    containerRef: import('react').RefObject<HTMLDivElement | null>;
    resetCursor: () => void;
    advanceCursor: () => void;
    highlightCurrentNote: () => void;
    highlightRange: (startIndex: number, endIndex: number) => void;
    applyHeatmap: (precisionMap: Record<number, number>) => void;
    onNoteClick: (handler: (data: {
        noteIndex: number;
        event: MouseEvent;
    }) => void) => (() => void) | undefined;
    scoreView: ScoreViewPort;
};
