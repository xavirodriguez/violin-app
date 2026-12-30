import type { Exercise } from '@/lib/domain/exercise';
interface ExercisePickerDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedId?: string;
    onSelect: (exercise: Exercise) => void;
}
/**
 * Lightweight exercise picker dialog without heavy per-card OSMD rendering.
 * Selecting an exercise loads it immediately in one click.
 */
export declare function ExercisePickerDialog({ open, onOpenChange, selectedId, onSelect, }: ExercisePickerDialogProps): import("react/jsx-runtime").JSX.Element;
export {};
