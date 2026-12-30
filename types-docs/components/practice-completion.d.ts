import { type CompletedPracticeSession } from '@/lib/domain/practice';
interface PracticeCompletionProps {
    onRestart: () => void;
    onNextExercise?: () => void;
    sessionData: CompletedPracticeSession | undefined;
}
export declare function PracticeCompletion({ onRestart, onNextExercise, sessionData, }: PracticeCompletionProps): import("react/jsx-runtime").JSX.Element | null;
export {};
