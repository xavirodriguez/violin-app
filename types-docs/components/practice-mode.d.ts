interface PracticeModeProps {
    initialZenMode?: boolean;
    onZenModeChange?: (isZen: boolean) => void;
}
/**
 * Practice Studio container: keeps controls, score, and live feedback visible together
 * on laptop and tablet viewports without chained modals or layout shifts.
 */
export declare function PracticeMode({ initialZenMode, onZenModeChange }: PracticeModeProps): import("react/jsx-runtime").JSX.Element;
export {};
