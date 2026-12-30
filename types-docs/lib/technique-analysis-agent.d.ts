import { TechniqueFrame, NoteSegment, NoteTechnique, Observation, AnalysisOptions } from './technique-types';
/**
 * A stateful agent that analyzes note segments to provide detailed technical feedback.
 */
export declare class TechniqueAnalysisAgent {
    private options;
    constructor(options?: AnalysisOptions);
    /**
     * Analyzes a `NoteSegment` and computes a comprehensive set of technique metrics.
     *
     * @remarks
     * This is the core analysis engine that evaluates 6 key technical domains:
     * 1. **Vibrato**: Rate (Hz), width (cents), and movement regularity.
     * 2. **Pitch Stability**: Drift, standard deviation, and "in-tune" ratio.
     * 3. **Attack/Release**: Response time and pitch scooping during onset.
     * 4. **Resonance**: Detection of 'Wolf Tones' or tonal instability.
     * 5. **Rhythm**: Onset timing and duration accuracy relative to BPM.
     * 6. **Transition**: Glissando and landing error between notes.
     *
     * @param params - The note segment and context (silence gaps, previous note).
     * @returns A structured {@link NoteTechnique} object with detailed metrics.
     */
    analyzeSegment(params: {
        segment: NoteSegment;
        gapFrames?: ReadonlyArray<TechniqueFrame>;
        prevSegment?: NoteSegment;
    }): NoteTechnique;
    /**
     * Generates a set of user-facing observations from the technique metrics.
     */
    generateObservations(technique: NoteTechnique): Observation[];
    private buildTechniqueObject;
    private collectObservations;
    private prioritizeObservations;
    private calculateStability;
    private computeStabilityMetrics;
    private calculateSettlingStd;
    private calculateInTuneRatio;
    private createEmptyStability;
    /**
     * Detects vibrato by analyzing pitch periodicities in the 4-10Hz range.
     *
     * @remarks
     * **Algorithm**:
     * 1. **Stability Gate**: Skips analysis if the pitch is too chaotic (stdDev is higher than 40 cents).
     * 2. **Detrending**: Removes linear pitch drift to isolate the oscillation.
     * 3. **Autocorrelation**: Finds the dominant period and regularity of the movement.
     *
     * @param frames - The pitched frames of the note.
     * @internal
     */
    private calculateVibrato;
    private assembleVibratoResult;
    private computeVibratoMetrics;
    private executeVibratoAnalysis;
    private calculateVibratoRate;
    private isVibratoCandidate;
    private isVibratoValid;
    private calculateAttackRelease;
    private executeAttackReleaseAnalysis;
    private createEmptyAttackRelease;
    private analyzeAttackPhase;
    private calculateAttackTime;
    private calculateStableRms;
    private calculatePitchScoop;
    private analyzeReleasePhase;
    private calculateResonance;
    private computeResonanceMetrics;
    private createEmptyResonance;
    private calculateLowConfRatio;
    private calculateRmsBeatingScore;
    /**
     * Detects 'Wolf Tones' or significant tonal instability.
     *
     * @remarks
     * A Wolf Tone is characterized by a "beating" sound caused by resonances in the instrument.
     * Mathematically, we detect it as a combination of:
     * - High RMS beating (amplitude modulation in the 4-12Hz range).
     * - High Pitch Chaos (frequency instability).
     * - Low Detection Confidence (phase cancellation/interference).
     *
     * @internal
     */
    private detectWolfTone;
    private calculateRhythm;
    private calculateTransition;
    private calculateTransitionTime;
    private calculateGlissAmount;
    private calculateLandingErrorMetric;
    private calculateCorrectionMetric;
    private calculateGlissando;
    private calculateLandingError;
    private calculateCorrectionCount;
    private generateStabilityObservations;
    private generateVibratoObservations;
    private analyzePresentVibrato;
    private checkSlowVibrato;
    private buildObservation;
    private assembleSlowVibratoObservation;
    private checkWideVibrato;
    private assembleWideVibratoObservation;
    private analyzeInconsistentVibrato;
    private isCandidateForInconsistency;
    private assembleInconsistentVibratoObservation;
    private generateAttackObservations;
    private analyzeSlowAttack;
    private analyzePitchScoop;
    private generateTransitionObservations;
    private analyzeAudibleGlissando;
    private assembleGlissandoObservation;
    private analyzeLandingError;
    private generateResonanceObservations;
    private assembleResonanceObservation;
    private generateRhythmObservations;
    private performLinearRegression;
    private calculateRegressionSums;
    private detrend;
    private findPeriod;
    private evaluatePeriod;
    private calculateAutocorrelation;
}
