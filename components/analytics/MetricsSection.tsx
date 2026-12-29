'use client'

import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { formatTime } from './utils'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface MetricsSectionProps {
  streak: number
  todayDuration: number
  totalSessions: number
  completedExercises: number
}

export function MetricsSection(props: MetricsSectionProps) {
  const { streak, todayDuration, totalSessions, completedExercises } = props
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).analytics
  const nf = new Intl.NumberFormat(language)
  const formattedToday = formatTime(todayDuration, language)

  return (
    <TooltipProvider delayDuration={300}>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          icon="🔥"
          value={nf.format(streak)}
          label={t.streak}
          tooltip={t.streakTip}
        />
        <MetricCard
          icon="⏱️"
          value={formattedToday}
          label={t.today}
          tooltip={t.todayTip}
        />
        <MetricCard
          icon="✓"
          value={nf.format(totalSessions)}
          label={t.sessions}
          tooltip={t.sessionsTip}
        />
        <MetricCard
          icon="📚"
          value={nf.format(completedExercises)}
          label={t.completed}
          tooltip={t.completedTip}
        />
      </div>
    </TooltipProvider>
  )
}

function MetricCard({
  icon,
  value,
  label,
  tooltip,
}: {
  icon: string
  value: string
  label: string
  tooltip: string
}) {
  return (
    <div className="bg-card border-border flex flex-col items-center justify-center rounded-lg border p-4 text-center">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={`${label}: ${tooltip}`}
            className="focus-visible:ring-ring mb-2 cursor-help rounded-full p-1 text-3xl focus-visible:ring-2 focus-visible:outline-none"
          >
            <span aria-hidden="true">{icon}</span>
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
      <div className="text-foreground text-3xl font-bold tabular-nums">{value}</div>
      <div className="text-muted-foreground text-sm">{label}</div>
    </div>
  )
}
