'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'

interface PracticeTimeSectionProps {
  data: Array<{ day: string; minutes: number }>
}

export function PracticeTimeSection(props: PracticeTimeSectionProps) {
  const { data } = props
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).analytics

  return (
    <section className="bg-card border-border rounded-lg border p-5">
      <h3 className="text-foreground mb-4 text-lg font-bold text-balance">{t.timeTitle}</h3>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data}>
          <XAxis
            dataKey="day"
            tick={{ fill: '#a1a1aa', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: 'oklch(0.205 0 0)',
              borderColor: 'oklch(0.269 0 0)',
              borderRadius: '8px',
              color: 'oklch(0.96 0 0)',
            }}
          />
          <Bar dataKey="minutes" fill="#4ADE80" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </section>
  )
}
