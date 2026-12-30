import type { Achievement, ExerciseStats, PersistedPracticeSession } from '@/lib/domain/practice'
import { toMs } from '@/lib/persistence/persistence-core'

export function migrateAnalyticsPersistence<TStore>(persisted: unknown, version: number): TStore {
  const persistedData = (persisted as Record<string, unknown>) || {}
  if (version < 3) {
    migrateV1V2(persistedData)
  }

  const sessions = migrateSessions(persistedData.sessions)
  const progressData = (persistedData.progress as Record<string, unknown>) || {}
  const achievements = migrateAchievements(progressData.achievements)
  const exerciseStats = migrateExerciseStats(progressData.exerciseStats)

  return {
    ...persistedData,
    sessions,
    progress: {
      ...progressData,
      achievements,
      exerciseStats,
    },
  } as unknown as TStore
}

function migrateSessions(sessions: unknown): PersistedPracticeSession[] {
  if (!Array.isArray(sessions)) return []

  return sessions.map((s: unknown) => {
    const session = (s as Record<string, unknown>) || {}
    const { startTime, endTime, ...rest } = session
    return {
      ...rest,
      startTimeMs: toMs(session.startTimeMs ?? startTime),
      endTimeMs: toMs(session.endTimeMs ?? endTime),
    } as unknown as PersistedPracticeSession
  })
}

function migrateAchievements(achievements: unknown): Achievement[] {
  if (!Array.isArray(achievements)) return []

  return achievements.map((a: unknown) => {
    const achievement = (a as Record<string, unknown>) || {}
    const { unlockedAt, ...rest } = achievement
    return {
      ...rest,
      unlockedAtMs: toMs(achievement.unlockedAtMs ?? unlockedAt),
    } as unknown as Achievement
  })
}

function migrateExerciseStats(stats: unknown): Record<string, ExerciseStats> {
  const rawStats = (stats as Record<string, Record<string, unknown>>) || {}
  const entries = Object.entries(rawStats).map(([key, value]) => {
    const stat = value || {}
    const { lastPracticed, ...rest } = stat
    return [key, { ...rest, lastPracticedMs: toMs(stat.lastPracticedMs ?? lastPracticed) }]
  })

  return Object.fromEntries(entries) as Record<string, ExerciseStats>
}

function migrateV1V2(data: Record<string, unknown>): void {
  if (Array.isArray(data.sessions)) {
    data.sessions = data.sessions.map(migrateSessionV1V2)
  }
  const progress = data.progress as Record<string, unknown> | undefined
  if (progress?.exerciseStats) {
    const stats = progress.exerciseStats as Record<string, Record<string, unknown>>
    Object.values(stats).forEach(migrateExerciseStatsV1V2)
  }
}

function migrateSessionV1V2(s: unknown): Record<string, unknown> {
  const session = (s as Record<string, unknown>) || {}
  const { duration, ...rest } = session
  const durationMs = ((session.durationMs as number) ?? (duration as number) ?? 0) * 1000
  const noteResults = Array.isArray(session.noteResults)
    ? session.noteResults.map(migrateNoteResultV1V2)
    : []

  return { ...rest, durationMs, noteResults }
}

function migrateNoteResultV1V2(nr: unknown): Record<string, unknown> {
  const noteResult = (nr as Record<string, unknown>) || {}
  const { timeToComplete, ...nrRest } = noteResult
  const ms = (noteResult.timeToCompleteMs as number) ?? (timeToComplete as number) ?? 0
  return { ...nrRest, timeToCompleteMs: ms }
}

function migrateExerciseStatsV1V2(stats: Record<string, unknown>): void {
  if (stats.fastestCompletion !== undefined && stats.fastestCompletionMs === undefined) {
    stats.fastestCompletionMs = (stats.fastestCompletion as number) * 1000
    delete stats.fastestCompletion
  }
}
