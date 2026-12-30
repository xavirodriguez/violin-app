import { z } from 'zod'

/**
 * Zod schema for validating persistent user preferences.
 *
 * @public
 */
export const PreferencesStateSchema = z.object({
  schemaVersion: z.literal(1).default(1),
  language: z.enum(['en', 'es']).default('es'),
  feedbackLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  showTechnicalDetails: z.boolean(),
  enableCelebrations: z.boolean(),
  enableHaptics: z.boolean(),
  soundFeedbackEnabled: z.boolean(),
})
