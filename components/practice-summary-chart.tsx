'use client'

import { Card } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { TrendingUp, TrendingDown } from 'lucide-react'

export interface NoteAttempt {
  noteIndex: number
  targetPitch: string
  accuracy: number
  cents: number
}

/**
 * Maps session note results into chart-ready note attempt summaries.
 */
export function mapNoteResultsToAttempts(
  noteResults: ReadonlyArray<{
    noteIndex: number
    targetPitch: string
    wasInTune: boolean
    averageCents: number
  }>,
): NoteAttempt[] {
  return noteResults.map((nr) => ({
    noteIndex: nr.noteIndex,
    targetPitch: nr.targetPitch,
    accuracy: nr.wasInTune ? 100 : Math.max(0, 100 - Math.abs(nr.averageCents)),
    cents: nr.averageCents,
  }))
}

interface PracticeSummaryChartProps {
  noteAttempts: NoteAttempt[]
}

/**
 * Visual summary of exercise performance with keyboard-accessible accuracy heatmap.
 */
export function PracticeSummaryChart({ noteAttempts }: PracticeSummaryChartProps) {
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).analytics

  if (noteAttempts.length === 0) return null

  const bestNote = [...noteAttempts].sort((a, b) => b.accuracy - a.accuracy)[0]
  const worstNote = [...noteAttempts].sort((a, b) => a.accuracy - b.accuracy)[0]

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <h4 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          {t.accuracyHeatmap}
        </h4>
        <TooltipProvider>
          <div className="bg-muted/20 border-border flex flex-wrap gap-1.5 rounded-xl border p-4">
            {noteAttempts.map((note, i) => (
              <Tooltip key={`${note.noteIndex}-${i}`}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={`${t.noteLabel} ${i + 1}: ${note.targetPitch}, ${t.accuracyLabel} ${note.accuracy.toFixed(0)}%`}
                    className="focus-visible:ring-ring h-10 w-6 cursor-help rounded-sm shadow-sm transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:scale-100"
                    style={{ backgroundColor: `hsl(${note.accuracy * 1.2}, 70%, 50%)` }}
                  />
                </TooltipTrigger>
                <TooltipContent>
                  <div className="space-y-0.5 text-xs tabular-nums">
                    <p className="font-bold">
                      {t.noteLabel} {i + 1}: {note.targetPitch}
                    </p>
                    <p>
                      {t.accuracyLabel}: {note.accuracy.toFixed(0)}%
                    </p>
                  </div>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </TooltipProvider>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="flex flex-row items-center gap-4 border-green-500/20 bg-green-500/10 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-500/20 text-green-400">
            <TrendingUp className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-muted-foreground text-xs font-medium">{t.bestIntonation}</p>
            <p className="text-xl font-bold text-green-400 tabular-nums">
              {bestNote.targetPitch}{' '}
              <span className="text-muted-foreground text-sm font-normal">
                ({bestNote.accuracy.toFixed(0)}%)
              </span>
            </p>
          </div>
        </Card>
        <Card className="flex flex-row items-center gap-4 border-amber-500/20 bg-amber-500/10 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
            <TrendingDown className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-muted-foreground text-xs font-medium">{t.needsWork}</p>
            <p className="text-xl font-bold text-amber-400 tabular-nums">
              {worstNote.targetPitch}{' '}
              <span className="text-muted-foreground text-sm font-normal">
                ({worstNote.accuracy.toFixed(0)}%)
              </span>
            </p>
          </div>
        </Card>
      </div>
    </div>
  )
}
