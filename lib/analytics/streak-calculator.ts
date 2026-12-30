import type { NoteResult, PersistedPracticeSession, PracticeSession } from '@/lib/domain/practice'

export const DAY_MS = 86_400_000

type SessionTimeCarrier = Pick<PracticeSession | PersistedPracticeSession, 'endTimeMs'>
type SessionMetricCarrier = Pick<
  PracticeSession | PersistedPracticeSession,
  'durationMs' | 'accuracy'
>

export interface StreakProgressTarget {
  currentStreak: number
  longestStreak: number
}

/**
 * Normalizes a Unix timestamp (ms) to local midnight (00:00:00.000).
 */
export function startOfDayMs(ms: number): number {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function calculateStreakUpdates(
  lastDayMs: number,
  nowMs: number = Date.now(),
): { shouldReset: boolean; shouldIncrement: boolean } {
  const today = startOfDayMs(nowMs)
  const yesterday = today - DAY_MS

  const shouldReset = lastDayMs === 0 || lastDayMs < yesterday
  const shouldIncrement = lastDayMs === yesterday

  return { shouldReset, shouldIncrement }
}

/**
 * Updates daily streak metrics given the sessions recorded BEFORE the newly completed session.
 */
export function updateStreak<T extends StreakProgressTarget>(
  progress: T,
  priorSessions: readonly SessionTimeCarrier[],
  nowMs: number = Date.now(),
): void {
  const mostRecentPrior = priorSessions[0]
  const lastDay = mostRecentPrior ? startOfDayMs(mostRecentPrior.endTimeMs) : 0
  const info = calculateStreakUpdates(lastDay, nowMs)

  if (info.shouldReset) {
    progress.currentStreak = 1
  } else if (info.shouldIncrement) {
    progress.currentStreak += 1
  }

  progress.longestStreak = Math.max(progress.longestStreak, progress.currentStreak)
}

export function calculatePracticeDays(sessions: readonly SessionTimeCarrier[]): number {
  const uniqueDays = new Set(sessions.map((s) => new Date(s.endTimeMs).toDateString()))
  return uniqueDays.size
}

export function calculateDailyMetrics(sessions: readonly SessionMetricCarrier[]): {
  duration: number
  accuracy: number
  sessionsCount: number
} {
  const durationSec = sessions.reduce((sum, s) => sum + Math.floor(s.durationMs / 1000), 0)
  const totalAcc = sessions.reduce((sum, s) => sum + s.accuracy, 0)
  const avgAccuracy = sessions.length > 0 ? totalAcc / sessions.length : 0

  return {
    duration: durationSec,
    accuracy: avgAccuracy,
    sessionsCount: sessions.length,
  }
}

export function calculateSessionSummary(noteResults: readonly NoteResult[]): {
  accuracy: number
  averageCents: number
  bestNote: string | undefined
  weakestNote: string | undefined
} {
  const inTuneNotes = noteResults.filter((nr) => nr.wasInTune).length
  const accuracy = noteResults.length > 0 ? (inTuneNotes / noteResults.length) * 100 : 0
  const totalCents = noteResults.reduce((sum, nr) => sum + Math.abs(nr.averageCents), 0)
  const averageCents = noteResults.length > 0 ? totalCents / noteResults.length : 0

  let bestNote: string | undefined
  let weakestNote: string | undefined

  if (noteResults.length > 0) {
    const sortedByCents = [...noteResults].sort(
      (a, b) => Math.abs(a.averageCents) - Math.abs(b.averageCents),
    )
    bestNote = sortedByCents[0].targetPitch
    weakestNote = sortedByCents[sortedByCents.length - 1].targetPitch
  }

  return { accuracy, averageCents, bestNote, weakestNote }
}
