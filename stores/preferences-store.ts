import { create } from 'zustand'
import { z } from 'zod'
import { UserPreferences, FeedbackLevel } from '@/lib/user-preferences'
import { analytics } from '@/lib/analytics-tracker'
import { validatedPersist } from '@/stores/persistence/validated-persist-middleware'
import { createMigrator } from '@/lib/persistence/migrator'
import { PreferencesStateSchema } from '@/lib/schemas/persistence.schema'

/**
 * Interface for the Preferences Store, extending base {@link UserPreferences}.
 *
 * @remarks
 * This store manages the persistent configuration for the application's
 * behavior and UI.
 *
 * @public
 */
interface PreferencesStore extends UserPreferences {
  /**
   * Persistence schema version.
   *
   * @remarks
   * Used by the migrator to handle state structure changes across versions.
   */
  schemaVersion: 1

  /**
   * Sets the pedagogical feedback level.
   *
   * @remarks
   * This level affects how many observations and what kind of technical
   * details are shown to the user during practice.
   *
   * @param level - The new feedback level (e.g., 'beginner', 'advanced').
   */
  setFeedbackLevel: (level: FeedbackLevel) => void

  /**
   * Toggles visibility of technical cents/hertz details in the UI.
   *
   * @remarks
   * When disabled, the UI provides simplified pedagogical feedback (e.g.,
   * "Too High", "Good!"). When enabled, it reveals raw intonation metrics
   * (e.g., "+12 cents", "441.2 Hz").
   */
  toggleTechnicalDetails: () => void

  /**
   * Toggles celebratory UI effects (e.g., confetti) on exercise completion.
   *
   * @remarks
   * Aimed at increasing student motivation upon mastering an exercise.
   */
  toggleCelebrations: () => void

  /**
   * Toggles haptic feedback for mobile devices.
   *
   * @remarks
   * Provides tactile pulses when a note is successfully held for the required
   * duration. Requires a device that supports the Vibration API.
   */
  toggleHaptics: () => void

  /**
   * Toggles audio-based feedback cues (beeps/tones) for correctness.
   *
   * @remarks
   * Useful for blind or low-vision users, or when the screen is not directly
   * visible during practice.
   */
  toggleSoundFeedback: () => void

  /**
   * Sets the interface language.
   *
   * @param language - 'en' or 'es'
   */
  setLanguage: (language: 'en' | 'es') => void

  /**
   * Resets all preferences to their initial factory default values.
   */
  resetToDefaults: () => void
}

/**
 * Initial/Default preference values for a new user session.
 *
 * @internal
 */
const DEFAULT_PREFERENCES: UserPreferences = {
  language: 'es',
  feedbackLevel: 'beginner',
  showTechnicalDetails: false,
  enableCelebrations: true,
  enableHaptics: true,
  soundFeedbackEnabled: false,
}

/**
 * Zustand store for managing persistent user preferences.
 *
 * @remarks
 * This store handles UI and pedagogical settings that customize the user experience.
 *
 * **Persistence Layer**:
 * It uses `validatedPersist` to ensure that data stored in `localStorage` remains
 * compliant with the `PreferencesStateSchema`. This prevents crashes due to corrupted
 * or outdated local storage data.
 *
 * **Telemetry**:
 * All critical preference changes are automatically tracked via the `analytics` service
 * to understand user engagement with different features.
 *
 * @example
 * ```ts
 * const { feedbackLevel, setFeedbackLevel } = usePreferencesStore();
 * ```
 *
 * **Persistence Strategy**:
 * Uses Zod validation on load to prevent corrupt local storage data from
 * crashing the application. Includes an incremental migrator for schema updates.
 *
 * @public
 */
export const usePreferencesStore = create<PreferencesStore>()(
  validatedPersist<PreferencesStore>(
    PreferencesStateSchema as z.ZodType<UserPreferences>,
    (set) => {
      const createToggle =
        (
          key:
            | 'showTechnicalDetails'
            | 'enableCelebrations'
            | 'enableHaptics'
            | 'soundFeedbackEnabled',
        ) =>
        () =>
          set((state) => ({ [key]: !state[key] }))

      return {
        schemaVersion: 1,
        ...DEFAULT_PREFERENCES,

        setLanguage: (language) => {
          set({ language })
          analytics.track('language_changed', { language })
        },
        setFeedbackLevel: (level) => {
          set({ feedbackLevel: level })
          analytics.track('feedback_level_changed', { level })
        },
        toggleTechnicalDetails: createToggle('showTechnicalDetails'),
        toggleCelebrations: createToggle('enableCelebrations'),
        toggleHaptics: createToggle('enableHaptics'),
        toggleSoundFeedback: createToggle('soundFeedbackEnabled'),
        resetToDefaults: () => set(DEFAULT_PREFERENCES),
      }
    },
    {
      name: 'violin-mentor-preferences',
      version: 1,
      migrate: createMigrator<PreferencesStore>({
        1: (state) => ({
          ...state,
          schemaVersion: 1 as const,
        }),
      }),
    },
  ),
)
