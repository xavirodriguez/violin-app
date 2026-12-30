import { CompletedPracticeSession } from '@/lib/domain/practice';
import { ScoreViewPort } from '@/lib/ports/score-view.port';
interface PracticeMainContentProps {
    isZenModeEnabled: boolean;
    centsTolerance: number;
    sheetMusicView: 'focused' | 'full';
    setSheetMusicView: (view: 'focused' | 'full') => void;
    osmd: {
        isReady: boolean;
        error: string | undefined;
        containerRef: import('react').RefObject<HTMLDivElement | null>;
        scoreView: ScoreViewPort;
        applyHeatmap?: (precisionMap: Record<number, number>) => void;
    };
    sessions: CompletedPracticeSession[];
    onToggleZenMode: () => void;
}
/**
 * Keeps the score pinned in a stable vertical slot across ready, active, and completed states.
 */
export declare function PracticeMainContent(props: PracticeMainContentProps): import("react/jsx-runtime").JSX.Element;
export {};
