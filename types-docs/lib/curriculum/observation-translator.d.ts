import { Observation } from '../technique-types';
/**
 * Pedagogical Translation Layer
 *
 * Maps technical metrics and internal observation codes to human-readable,
 * encouraging, and actionable advice for violin students.
 */
export interface TranslatedObservation extends Observation {
    friendlyTitle: string;
    friendlyDescription: string;
    remedyTip: string;
    visualAidUrl?: string;
}
export declare const OBSERVATION_TRANSLATIONS: Record<string, Partial<TranslatedObservation>>;
/**
 * Translates a raw technical observation into a student-friendly version.
 */
export declare function translateObservation(obs: Observation): TranslatedObservation;
