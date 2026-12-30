import { PracticeStatus } from '@/lib/domain/practice';
interface PracticeControlsProps {
    status: PracticeStatus;
    hasExercise: boolean;
    exerciseName?: string;
    indicatedBpm?: number;
    onStart: () => void;
    onStop: () => void;
    onRestart: () => void;
    onOpenExercisePicker?: () => void;
    onPlayReference?: () => void;
    isReferencePlaying?: boolean;
    onToggleMetronome?: () => void;
    isMetronomeActive?: boolean;
    visualBeat?: boolean;
    bpm: number;
    onBpmChange: (bpm: number) => void;
    progress: number;
    currentNoteIndex: number;
    totalNotes: number;
}
/**
 * Single compact horizontal control bar for Practice Studio (laptop & tablet).
 * Keeps identical vertical height between ready and active states to prevent layout shift.
 */
export declare function PracticeControls(props: PracticeControlsProps): import("react/jsx-runtime").JSX.Element;
export {};
