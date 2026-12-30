export interface NoteAttempt {
    noteIndex: number;
    targetPitch: string;
    accuracy: number;
    cents: number;
}
/**
 * Maps session note results into chart-ready note attempt summaries.
 */
export declare function mapNoteResultsToAttempts(noteResults: ReadonlyArray<{
    noteIndex: number;
    targetPitch: string;
    wasInTune: boolean;
    averageCents: number;
}>): NoteAttempt[];
interface PracticeSummaryChartProps {
    noteAttempts: NoteAttempt[];
}
/**
 * Visual summary of exercise performance with keyboard-accessible accuracy heatmap.
 */
export declare function PracticeSummaryChart({ noteAttempts }: PracticeSummaryChartProps): import("react/jsx-runtime").JSX.Element | null;
export {};
