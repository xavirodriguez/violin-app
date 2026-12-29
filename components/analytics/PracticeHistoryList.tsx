'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useAnalyticsStore } from '@/stores/analytics-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { PersistedPracticeSession } from '@/lib/domain/practice'
import { History, ChevronDown, ChevronUp, Clock, Target, Calendar } from 'lucide-react'
import { PracticeSummaryChart } from '../practice-summary-chart'
import { cn } from '@/lib/utils'

export function PracticeHistoryList() {
  const { sessions } = useAnalyticsStore()
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).analytics

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <History className="text-muted-foreground h-5 w-5" aria-hidden="true" />
        <h3 className="text-foreground text-lg font-bold text-balance">{t.historyTitle}</h3>
      </div>

      {sessions.length === 0 ? (
        <Card className="border-border bg-muted/20 p-8 text-center">
          <p className="text-muted-foreground text-sm">{t.historyEmpty}</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {sessions.slice(0, 10).map((session) => (
            <HistoryItem key={session.id} session={session} language={language} />
          ))}
        </div>
      )}
    </section>
  )
}

function HistoryItem({
  session,
  language,
}: {
  session: PersistedPracticeSession
  language: 'es' | 'en'
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const t = useTranslation(language).analytics
  const dateFormatter = new Intl.DateTimeFormat(language, { dateStyle: 'medium' })
  const timeFormatter = new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit' })
  const date = dateFormatter.format(new Date(session.endTimeMs))
  const time = timeFormatter.format(new Date(session.endTimeMs))
  const duration = Math.round(session.durationMs / 1000)

  return (
    <Card className="border-border bg-card overflow-hidden py-0">
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((prev) => !prev)}
        className="hover:bg-muted/40 focus-visible:ring-ring flex w-full items-center justify-between gap-4 p-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
      >
        <div className="min-w-0 flex-1">
          <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium tracking-tight uppercase">
            <Calendar className="h-3 w-3" aria-hidden="true" /> {date}
          </span>
          <p className="text-foreground truncate font-semibold">{session.exerciseName}</p>
        </div>

        <div className="flex shrink-0 items-center gap-4 sm:gap-6">
          <div className="text-muted-foreground hidden items-center gap-1.5 sm:flex">
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span className="font-mono text-sm tabular-nums">{duration}&nbsp;s</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Target className="text-muted-foreground h-4 w-4" aria-hidden="true" />
            <Badge
              variant={session.accuracy > 85 ? 'default' : 'outline'}
              className={cn(
                'tabular-nums',
                session.accuracy > 85 && 'bg-green-600 text-white hover:bg-green-600/90',
              )}
            >
              {Math.round(session.accuracy)}%
            </Badge>
          </div>

          {isExpanded ? (
            <ChevronUp className="text-muted-foreground h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="text-muted-foreground h-4 w-4" aria-hidden="true" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="border-border bg-muted/20 border-t p-5">
          <p className="text-muted-foreground mb-4 text-xs font-bold tracking-widest uppercase">
            {t.detailedAccuracy}
          </p>
          <PracticeSummaryChart
            noteAttempts={session.noteResults.map((nr) => ({
              noteIndex: nr.noteIndex,
              targetPitch: nr.targetPitch,
              accuracy: nr.wasInTune ? 100 : Math.max(0, 100 - Math.abs(nr.averageCents)),
              cents: nr.averageCents,
            }))}
          />

          <div className="text-muted-foreground mt-5 flex flex-wrap justify-between gap-2 font-mono text-[11px] tabular-nums">
            <span>
              {t.sessionId}: {session.id.slice(0, 8)}…
            </span>
            <span>
              {t.completedAt} {time}
            </span>
          </div>
        </div>
      )}
    </Card>
  )
}
