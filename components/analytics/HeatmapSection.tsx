'use client'

import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { PracticeSummaryChart } from '../practice-summary-chart'

interface HeatmapSectionProps {
  data: Array<{
    noteIndex: number
    targetPitch: string
    accuracy: number
    cents: number
  }>
}

export function HeatmapSection(props: HeatmapSectionProps) {
  const { data } = props
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).analytics

  if (!data || data.length === 0) return null

  return (
    <section className="bg-card border-border rounded-lg border p-5">
      <h3 className="text-foreground mb-4 text-lg font-bold text-balance">{t.lastHeatmap}</h3>
      <PracticeSummaryChart noteAttempts={data} />
    </section>
  )
}
