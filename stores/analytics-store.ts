import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { NoteTechnique } from '@/lib/technique-types'
import {
  type Achievement,
  type CompletedPracticeSession,
  type ExerciseStats,
  type LivePracticeSession,
  type NoteResult,
  type PersistedPracticeSession,
  toPersistedSession,
} from '@/lib/domain/practice'
import type { Exercise } from '@/lib/domain/exercise'
import { checkAchievements } from '@/lib/achievements/achievement-checker'
import type { AchievementCheckStats } from '@/lib/achievements/achievement-definitions'
import { analytics } from '@/lib/analytics-tracker'
import { estimateLocalStorageUsagePercent } from '@/lib/storage/storage-monitor'
import {
  DAY_MS,
  calculateDailyMetrics,
  calculatePracticeDays,
  calculateSessionSummary,
  startOfDayMs,
  updateStreak,
} from '@/lib/analytics/streak-calculator'
import { calculateSkills, updateExerciseStats } from '@/lib/analytics/skill-calculator'
import { migrateAnalyticsPersistence } from '@/lib/analytics/analytics-migration'
import { toast } from 'sonner'

/**
 * Long-term progress and skill model for the user.
 */
export interface UserProgress {
  userId: string
  totalPracticeSessions: number
  totalPracticeTime: number
  exercisesCompleted: Exercise['id'][]
  currentStreak: number
  longestStreak: number
  intonationSkill: number
  rhythmSkill: number
  overallSkill: number
  achievements: Achievement[]
  exerciseStats: Record<string, ExerciseStats>
}

/** Parameters for recording a note attempt. */
interface RecordAttemptParams {
  noteIndex: number
  targetPitch: string
  cents: number
  wasInTune: boolean
}

/** Parameters for recording a note completion. */
interface RecordCompletionParams {
  noteIndex: number
  timeToCompleteMs?: number
  technique?: NoteTechnique
}

/**
 * Interface for the Analytics Store, managing long-term progress and session history.
 *
 * @public
 */
export interface AnalyticsStore {
  currentSession: LivePracticeSession | undefined
  cleanOldSessions: (count?: number) => void
  sessions: PersistedPracticeSession[]
  progress: UserProgress
  onAchievementUnlocked?: (achievement: Achievement) => void
  currentPerfectStreak: number

  startSession: (params: {
    exerciseId: string
    exerciseName: string
    mode: 'tuner' | 'practice'
  }) => void
  endSession: () => void
  recordNoteAttempt: (params: RecordAttemptParams) => void
  recordNoteCompletion: (params: RecordCompletionParams) => void
  checkAndUnlockAchievements: () => void
  getSessionHistory: (days?: number) => PersistedPracticeSession[]
  getExerciseStats: (exerciseId: string) => ExerciseStats | undefined
  getTodayStats: () => { duration: number; accuracy: number; sessionsCount: number }
  getStreakInfo: () => { current: number; longest: number }
}

/**
 * Zustand store for persistent analytics and progress tracking.
 */
export const useAnalyticsStore = create<AnalyticsStore>()(
  persist<AnalyticsStore, [], [], Pick<AnalyticsStore, 'sessions' | 'progress'>>(
    (set, get) => ({
      currentSession: undefined,
      sessions: [],
      currentPerfectStreak: 0,
      onAchievementUnlocked: undefined,
      progress: {
        userId: 'default',
        totalPracticeSessions: 0,
        totalPracticeTime: 0,
        exercisesCompleted: [],
        currentStreak: 0,
        longestStreak: 0,
        intonationSkill: 0,
        rhythmSkill: 0,
        overallSkill: 0,
        achievements: [],
        exerciseStats: {},
      },

      startSession: (params) => {
        analytics.track('practice_session_started', params)
        const currentSession: LivePracticeSession = {
          id: crypto.randomUUID(),
          startTimeMs: Date.now(),
          exerciseId: params.exerciseId,
          exerciseName: params.exerciseName,
          mode: params.mode,
          notesAttempted: 0,
          notesCompleted: 0,
          accuracy: 0,
          averageCents: 0,
          noteResults: [],
        }
        set({ currentSession })
      },

      endSession: () => {
        const { currentSession, sessions, progress } = get()
        if (!currentSession) return

        const endTimeMs = Date.now()
        const completedSession: CompletedPracticeSession = {
          ...currentSession,
          endTimeMs,
          durationMs: endTimeMs - currentSession.startTimeMs,
        }
        const persistedSession = toPersistedSession(completedSession)
        const newSessions = [persistedSession, ...sessions].slice(0, 100)
        const newProgress = buildUpdatedProgress(progress, completedSession, sessions)

        analytics.track('practice_session_completed', {
          exerciseId: persistedSession.exerciseId,
          durationMs: persistedSession.durationMs,
          accuracy: persistedSession.accuracy,
        })

        set({
          currentSession: undefined,
          sessions: newSessions,
          progress: newProgress,
        })
        checkStorageThresholds()
      },

      recordNoteAttempt: (params) => {
        set((state) => {
          if (!state.currentSession) return state
          const nextNoteResults = upsertNoteAttempt(state.currentSession.noteResults, params)
          const summary = calculateSessionSummary(nextNoteResults)
          return {
            currentSession: {
              ...state.currentSession,
              notesAttempted: state.currentSession.notesAttempted + 1,
              noteResults: nextNoteResults,
              ...summary,
            },
          }
        })
      },

      recordNoteCompletion: (params) => {
        const state = get()
        if (!state.currentSession) return
        const noteResult = state.currentSession.noteResults.find(
          (nr) => nr.noteIndex === params.noteIndex,
        )
        const wasPerfect = noteResult !== undefined && Math.abs(noteResult.averageCents) < 5
        const newStreak = wasPerfect ? state.currentPerfectStreak + 1 : 0

        if (newStreak > 0 && newStreak % 5 === 0) {
          analytics.track('perfect_note_streak', { streak_length: newStreak })
        }

        set((s) => {
          if (!s.currentSession) return s
          const noteResults = s.currentSession.noteResults.map((nr) =>
            nr.noteIndex === params.noteIndex
              ? { ...nr, timeToCompleteMs: params.timeToCompleteMs, technique: params.technique }
              : nr,
          )
          return {
            currentPerfectStreak: newStreak,
            currentSession: {
              ...s.currentSession,
              notesCompleted: s.currentSession.notesCompleted + 1,
              noteResults,
            },
          }
        })
        get().checkAndUnlockAchievements()
      },

      checkAndUnlockAchievements: () => {
        const state = get()
        if (!state.currentSession) return

        const stats = buildAchievementStats(state, state.currentSession)
        const unlockedIds = state.progress.achievements.map((a) => a.id)
        const newAchievements = checkAchievements({ stats, unlockedAchievementIds: unlockedIds })

        if (newAchievements.length > 0) {
          set((prev) => ({
            progress: {
              ...prev.progress,
              achievements: [...prev.progress.achievements, ...newAchievements],
            },
          }))
          for (const achievement of newAchievements) {
            state.onAchievementUnlocked?.(achievement)
            analytics.track('achievement_unlocked', {
              achievementId: achievement.id,
              achievementName: achievement.name,
            })
          }
        }
      },

      getSessionHistory: (days = 7) => {
        const cutoffMs = Date.now() - days * DAY_MS
        return get().sessions.filter((session) => session.endTimeMs >= cutoffMs)
      },

      getExerciseStats: (exerciseId) => get().progress.exerciseStats[exerciseId],

      getTodayStats: () => {
        const today = startOfDayMs(Date.now())
        const todaySessions = get().sessions.filter((s) => startOfDayMs(s.endTimeMs) === today)
        return calculateDailyMetrics(todaySessions)
      },

      getStreakInfo: () => ({
        current: get().progress.currentStreak,
        longest: get().progress.longestStreak,
      }),

      cleanOldSessions: (count = 50) => {
        set((state) => ({
          sessions: state.sessions.slice(0, Math.max(0, state.sessions.length - count)),
        }))
        toast.success('History cleaned', {
          description: `Removed oldest ${count} sessions.`,
        })
      },
    }),
    {
      name: 'violin-analytics',
      version: 3,
      migrate: (persisted: unknown, version: number) => {
        if (!persisted) return persisted as AnalyticsStore
        return migrateAnalyticsPersistence<AnalyticsStore>(persisted, version)
      },
      partialize: (state) => ({
        sessions: state.sessions,
        progress: state.progress,
      }),
    },
  ),
)

function buildUpdatedProgress(
  progress: UserProgress,
  completedSession: CompletedPracticeSession,
  priorSessions: readonly PersistedPracticeSession[],
): UserProgress {
  const nextStats = updateExerciseStats({
    exerciseStats: progress.exerciseStats,
    exerciseId: completedSession.exerciseId,
    accuracy: completedSession.accuracy,
    durationMs: completedSession.durationMs,
    endTimeMs: completedSession.endTimeMs,
  })
  const exercisesCompleted = progress.exercisesCompleted.includes(completedSession.exerciseId)
    ? progress.exercisesCompleted
    : [...progress.exercisesCompleted, completedSession.exerciseId]

  const nextProgress: UserProgress = {
    ...progress,
    totalPracticeSessions: progress.totalPracticeSessions + 1,
    totalPracticeTime: progress.totalPracticeTime + Math.floor(completedSession.durationMs / 1000),
    exerciseStats: nextStats,
    exercisesCompleted,
  }

  updateStreak(nextProgress, priorSessions)
  calculateSkills(nextProgress, [completedSession, ...priorSessions])
  return nextProgress
}

function upsertNoteAttempt(noteResults: NoteResult[], params: RecordAttemptParams): NoteResult[] {
  const existing = noteResults.find((nr) => nr.noteIndex === params.noteIndex)
  if (!existing) {
    return [
      ...noteResults,
      {
        noteIndex: params.noteIndex,
        targetPitch: params.targetPitch,
        attempts: 1,
        timeToCompleteMs: undefined,
        averageCents: params.cents,
        wasInTune: params.wasInTune,
      },
    ]
  }

  return noteResults.map((nr) => {
    if (nr.noteIndex !== params.noteIndex) return nr
    const attempts = nr.attempts + 1
    return {
      ...nr,
      targetPitch: params.targetPitch,
      attempts,
      averageCents: (nr.averageCents * nr.attempts + params.cents) / attempts,
      wasInTune: params.wasInTune,
    }
  })
}

function buildAchievementStats(
  state: AnalyticsStore,
  currentSession: LivePracticeSession,
): AchievementCheckStats {
  const totalNotesCompleted =
    state.sessions.reduce((sum, s) => sum + s.notesCompleted, 0) + currentSession.notesCompleted
  return {
    currentSession: {
      correctNotes: currentSession.notesCompleted,
      perfectNoteStreak: state.currentPerfectStreak,
      accuracy: currentSession.accuracy,
      durationMs: Date.now() - currentSession.startTimeMs,
      exerciseId: currentSession.exerciseId,
    },
    totalSessions: state.sessions.length,
    totalPracticeDays: calculatePracticeDays(state.sessions),
    currentStreak: state.progress.currentStreak,
    longestStreak: state.progress.longestStreak,
    exercisesCompleted: state.progress.exercisesCompleted || [],
    totalPracticeTimeMs: state.progress.totalPracticeTime * 1000,
    averageAccuracy: state.progress.overallSkill,
    totalNotesCompleted,
  }
}

function checkStorageThresholds(): void {
  const usage = estimateLocalStorageUsagePercent()
  if (usage > 95) {
    toast.error('Storage full', {
      description: 'Please clean up your history to save more data.',
    })
  } else if (usage > 80) {
    toast('Storage usage high', { description: 'Consider exporting your data soon.' })
  }
}
