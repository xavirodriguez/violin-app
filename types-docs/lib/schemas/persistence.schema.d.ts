import { z } from 'zod';
/**
 * Zod schema for validating persistent user preferences.
 *
 * @public
 */
export declare const PreferencesStateSchema: z.ZodObject<{
    schemaVersion: z.ZodDefault<z.ZodLiteral<1>>;
    language: z.ZodDefault<z.ZodEnum<["en", "es"]>>;
    feedbackLevel: z.ZodEnum<["beginner", "intermediate", "advanced"]>;
    showTechnicalDetails: z.ZodBoolean;
    enableCelebrations: z.ZodBoolean;
    enableHaptics: z.ZodBoolean;
    soundFeedbackEnabled: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    schemaVersion: 1;
    language: "es" | "en";
    feedbackLevel: "beginner" | "intermediate" | "advanced";
    showTechnicalDetails: boolean;
    enableCelebrations: boolean;
    enableHaptics: boolean;
    soundFeedbackEnabled: boolean;
}, {
    feedbackLevel: "beginner" | "intermediate" | "advanced";
    showTechnicalDetails: boolean;
    enableCelebrations: boolean;
    enableHaptics: boolean;
    soundFeedbackEnabled: boolean;
    schemaVersion?: 1 | undefined;
    language?: "es" | "en" | undefined;
}>;
