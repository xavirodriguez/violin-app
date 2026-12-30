import type {
  ExerciseStats,
  PersistedPracticeSession,
  PracticeSession,
} from '@/lib/domain/practice'

type AnyCompletedSession = PracticeSession | PersistedPracticeSession

export interface SkillProgressTarget {
  intonationSkill: number
  rhythmSkill: number
  overallSkill: number
}

export function calculateIntonationSkill(sessions: readonly AnyCompletedSession[]): number {
  if (sessions.length === 0) return 0
  const recentSessions = sessions.slice(0, 10)
  const totalAcc = recentSessions.reduce((sum, s) => sum + s.accuracy, 0)
  const avgAccuracy = totalAcc / recentSessions.length
  const trend =
    recentSessions.length >= 5 ? recentSessions[0].accuracy - recentSessions[4].accuracy : 0
  return Math.min(100, Math.max(0, avgAccuracy + trend * 0.5))
}

interface RhythmMetrics {
  totalError: number
  inWindowCount: number
  totalCount: number
}

export function calculateRhythmSkill(sessions: readonly AnyCompletedSession[]): number {
  if (sessions.length === 0) return 0
  const recentSessions = sessions.slice(0, 10)
  const metrics: RhythmMetrics = { totalError: 0, inWindowCount: 0, totalCount: 0 }

  for (const session of recentSessions) {
    for (const nr of session.noteResults) {
      const onsetError = nr.technique?.rhythm?.onsetErrorMs
      if (onsetError !== undefined) {
        const error = Math.abs(onsetError)
        metrics.totalError += error
        metrics.inWindowCount += error <= 40 ? 1 : 0
        metrics.totalCount += 1
      }
    }
  }

  if (metrics.totalCount === 0) return 0
  const mae = metrics.totalError / metrics.totalCount
  const percentInWindow = (metrics.inWindowCount / metrics.totalCount) * 100
  const maeScore = Math.max(0, 100 - mae / 4)
  return Math.round((maeScore + percentInWindow) / 2)
}

export function calculateSkills<T extends SkillProgressTarget>(
  progress: T,
  sessions: readonly AnyCompletedSession[],
): void {
  progress.intonationSkill = calculateIntonationSkill(sessions)
  progress.rhythmSkill = calculateRhythmSkill(sessions)
  progress.overallSkill = Math.round((progress.intonationSkill + progress.rhythmSkill) / 2)
}

export function updateExerciseStats(params: {
  exerciseStats: Record<string, ExerciseStats>
  exerciseId: string
  accuracy: number
  durationMs: number
  endTimeMs: number
}): Record<string, ExerciseStats> {
  const { exerciseStats, exerciseId, accuracy, durationMs, endTimeMs } = params
  const existing = exerciseStats[exerciseId]
  const bestAccuracy = Math.max(existing?.bestAccuracy ?? 0, accuracy)
  const timesCompleted = (existing?.timesCompleted ?? 0) + 1
  const averageAccuracy = existing
    ? (existing.averageAccuracy * existing.timesCompleted + accuracy) / timesCompleted
    : accuracy

  const updated: ExerciseStats = {
    exerciseId,
    timesCompleted,
    bestAccuracy,
    averageAccuracy,
    fastestCompletionMs: existing ? Math.min(existing.fastestCompletionMs, durationMs) : durationMs,
    lastPracticedMs: endTimeMs,
  }

  return { ...exerciseStats, [exerciseId]: updated }
}
