import { Observation } from '@/lib/technique-types';
/**
 * Props for the {@link PracticeFeedback} component.
 *
 * @public
 */
export interface PracticeFeedbackProps {
    targetNote: string;
    detectedPitchName: string | undefined;
    centsOff: number | undefined;
    status: string;
    centsTolerance?: number;
    liveObservations?: Observation[];
    holdDuration?: number;
    requiredHoldTime?: number;
    perfectNoteStreak?: number;
}
/**
 * Real-time pedagogical feedback with fixed minimum height (zero CLS)
 * and full respect for `showTechnicalDetails`, `feedbackLevel`, and `language`.
 */
export declare function PracticeFeedback(props: PracticeFeedbackProps): import("react/jsx-runtime").JSX.Element;
