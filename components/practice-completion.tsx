'use client'

import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Trophy, Star, RotateCcw, ArrowRight, TrendingUp, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PracticeSummaryChart } from './practice-summary-chart'
import { useAnalyticsStore } from '@/stores/analytics-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { type CompletedPracticeSession } from '@/lib/domain/practice'
import { cn } from '@/lib/utils'

interface PracticeCompletionProps {
  onRestart: () => void
  onNextExercise?: () => void
  sessionData: CompletedPracticeSession | undefined
}

export function PracticeCompletion({
  onRestart,
  onNextExercise,
  sessionData,
}: PracticeCompletionProps) {
  const { getSessionHistory } = useAnalyticsStore()
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice
  const nf = new Intl.NumberFormat(language)

  const stars = useMemo(() => {
    if (!sessionData) return 1
    const { accuracy, averageCents } = sessionData
    if (accuracy >= 95 && Math.abs(averageCents) < 5) return 3
    if (accuracy >= 85 && Math.abs(averageCents) < 10) return 2
    return 1
  }, [sessionData])

  const weekStats = useMemo(() => {
    const history = getSessionHistory(7)
    const sessions = history.length
    const totalMinutes = Math.floor(history.reduce((sum, s) => sum + s.durationMs, 0) / 60000)
    const avgAccuracy =
      sessions > 0 ? history.reduce((sum, s) => sum + s.accuracy, 0) / sessions : 0
    return { sessions, totalMinutes, avgAccuracy }
  }, [getSessionHistory])

  if (!sessionData) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-4"
    >
      <Card className="border-primary/25 bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Trophy className="text-primary h-9 w-9" aria-hidden="true" />
            <div>
              <h3 className="text-foreground text-xl font-bold text-balance">
                {copy.completionTitle}
              </h3>
              <p className="text-muted-foreground text-sm">
                {copy.completionSummary} “{sessionData.exerciseName}”
              </p>
            </div>
          </div>

          <div
            className="flex items-center gap-1.5"
            aria-label={`${stars} ${copy.starsLabel}`}
          >
            {[1, 2, 3].map((i) => (
              <Star
                key={i}
                className={cn(
                  'h-7 w-7',
                  i <= stars ? 'fill-amber-400 text-amber-400' : 'text-muted',
                )}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">
          <div className="flex items-center gap-2.5 rounded-lg border border-green-500/20 bg-green-500/10 p-3">
            <TrendingUp className="h-4 w-4 text-green-400" aria-hidden="true" />
            <div>
              <p className="text-[10px] font-bold tracking-wider text-green-400 uppercase">
                {copy.bestNote}
              </p>
              <p className="text-foreground font-mono text-base font-bold tabular-nums">
                {sessionData.bestNote || '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-amber-500/20 bg-amber-500/10 p-3">
            <AlertCircle className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <div>
              <p className="text-[10px] font-bold tracking-wider text-amber-400 uppercase">
                {copy.focusArea}
              </p>
              <p className="text-foreground font-mono text-base font-bold tabular-nums">
                {sessionData.weakestNote || '—'}
              </p>
            </div>
          </div>

          <div className="border-border bg-muted/30 rounded-lg border p-3">
            <p className="text-muted-foreground text-[10px] uppercase">{copy.sessions7d}</p>
            <p className="text-foreground font-mono text-base font-bold tabular-nums">
              {nf.format(weekStats.sessions)}
            </p>
          </div>

          <div className="border-border bg-muted/30 rounded-lg border p-3">
            <p className="text-muted-foreground text-[10px] uppercase">{copy.time7d}</p>
            <p className="text-foreground font-mono text-base font-bold tabular-nums">
              {nf.format(weekStats.totalMinutes)}&nbsp;min
            </p>
          </div>

          <div className="border-border bg-muted/30 rounded-lg border p-3">
            <p className="text-muted-foreground text-[10px] uppercase">{copy.avgAcc}</p>
            <p className="text-foreground font-mono text-base font-bold tabular-nums">
              {weekStats.avgAccuracy.toFixed(0)}%
            </p>
          </div>
        </div>

        <div className="mt-5">
          <PracticeSummaryChart
            noteAttempts={sessionData.noteResults.map((nr) => ({
              noteIndex: nr.noteIndex,
              targetPitch: nr.targetPitch,
              accuracy: nr.wasInTune ? 100 : Math.max(0, 100 - Math.abs(nr.averageCents)),
              cents: nr.averageCents,
            }))}
          />
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="outline" size="lg" className="flex-1 gap-2" onClick={onRestart}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {copy.again}
          </Button>
          {onNextExercise && (
            <Button size="lg" className="flex-1 gap-2 font-semibold" onClick={onNextExercise}>
              {copy.nextExercise}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </Card>
    </motion.div>
  )
}
