'use client'

import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { Progress } from '@/components/ui/progress'

interface SkillSectionProps {
  intonation: number
  rhythm: number
  overall: number
}

export function SkillSection(props: SkillSectionProps) {
  const { intonation, rhythm, overall } = props
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).analytics

  return (
    <section className="bg-card border-border space-y-3 rounded-lg border p-5">
      <h3 className="text-foreground text-lg font-bold text-balance">{t.skillsTitle}</h3>
      <SkillBar label={t.intonation} value={intonation} />
      <SkillBar label={t.rhythm} value={rhythm} />
      <SkillBar label={t.overall} value={overall} />
    </section>
  )
}

function SkillBar({ label, value }: { label: string; value: number }) {
  const clamped = Math.max(0, Math.min(100, value))
  const roundedValue = Math.round(clamped)

  return (
    <div className="flex items-center gap-4">
      <div className="text-muted-foreground w-24 shrink-0 text-sm">{label}</div>
      <Progress value={clamped} aria-label={`${label}: ${roundedValue}%`} className="h-3 flex-1" />
      <div className="text-foreground w-12 shrink-0 text-right font-mono text-sm font-bold tabular-nums">
        {roundedValue}%
      </div>
    </div>
  )
}
