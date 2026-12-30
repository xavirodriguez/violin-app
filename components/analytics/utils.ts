import { PracticeSession, NoteResult } from '@/lib/domain/practice'

export function formatTime(seconds: number, locale = 'es'): string {
  const nf = new Intl.NumberFormat(locale)
  if (seconds < 60) {
    return `${nf.format(Math.round(seconds))}\u00A0s`
  }

  const minutes = Math.floor(seconds / 60)
  return `${nf.format(minutes)}\u00A0min`
}

export function getLast7DaysData(sessions: PracticeSession[], locale = 'es') {
  const dayOffsets = [6, 5, 4, 3, 2, 1, 0]
  return dayOffsets.map((offset) => getDailyStats({ sessions, dayOffset: offset, locale }))
}

interface DailyStatsParams {
  sessions: PracticeSession[]
  dayOffset: number
  locale?: string
}

export function getDailyStats(params: DailyStatsParams) {
  const { sessions, dayOffset, locale = 'es' } = params
  const targetDate = new Date()
  targetDate.setDate(targetDate.getDate() - dayOffset)

  const dayName = getDayName(targetDate, locale)
  const daySessions = filterSessionsByDate(sessions, targetDate)
  const totalMinutes = calculateTotalMinutes(daySessions)

  return {
    day: dayName,
    minutes: Math.round(totalMinutes),
  }
}

export function getDayName(date: Date, locale = 'es'): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date)
}

export function filterSessionsByDate(sessions: PracticeSession[], date: Date) {
  const targetDateString = date.toDateString()
  return sessions.filter(
    (session) => new Date(session.endTimeMs).toDateString() === targetDateString,
  )
}

export function calculateTotalMinutes(sessions: PracticeSession[]): number {
  const MS_PER_MINUTE = 60000
  return sessions.reduce((sum, session) => sum + session.durationMs / MS_PER_MINUTE, 0)
}

export function getHeatmapData(lastSession: PracticeSession | undefined) {
  const sessionResults = lastSession ? lastSession.noteResults : []
  return sessionResults.map(mapNoteResultToHeatmapItem)
}

function mapNoteResultToHeatmapItem(result: NoteResult) {
  const { noteIndex, targetPitch, wasInTune, averageCents } = result
  const accuracy = wasInTune ? 100 : Math.max(0, 100 - Math.abs(averageCents))

  return {
    noteIndex,
    targetPitch,
    accuracy,
    cents: averageCents,
  }
}
