import { PracticeUIEvent, PracticeStatus } from '@/lib/domain/practice';
interface UsePracticeShortcutsParams {
    status: PracticeStatus;
    dispatch: (event: PracticeUIEvent) => void;
    onToggleZenMode: () => void;
    hasExercise?: boolean;
    currentNoteIndex?: number;
    isCountdownActive?: boolean;
    isZenMode?: boolean;
    onStartWithCountdown?: () => void;
    onCancelCountdown?: () => void;
    onRestartExercise?: () => void;
}
/**
 * Hook to manage keyboard shortcuts for the practice session.
 */
export declare function usePracticeShortcuts(params: UsePracticeShortcutsParams): void;
export {};
