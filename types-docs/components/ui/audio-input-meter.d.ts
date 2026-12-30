interface AudioInputMeterProps {
    analyser?: AnalyserNode;
    className?: string;
    label?: string;
}
/**
 * A real-time visual meter for audio input level using GPU `scaleX` transforms.
 */
export declare function AudioInputMeter({ analyser, className, label }: AudioInputMeterProps): import("react/jsx-runtime").JSX.Element;
export {};
