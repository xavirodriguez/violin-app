'use client'

import { Button } from '@/components/ui/button'
import { useAudioPlayer } from '@/hooks/use-audio-player'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { OPEN_STRING_TONES } from '@/lib/reference-tones'
import { cn } from '@/lib/utils'

/**
 * Open-string reference tones (G-D-A-E) used while tuning and as a practice aid.
 */
export function ReferenceTones({ className }: { className?: string }) {
  const player = useAudioPlayer()
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language)

  return (
    <div
      role="group"
      aria-label={t.tuner.refTonesGroup}
      className={cn('flex flex-wrap items-center gap-2', className)}
    >
      <span className="text-muted-foreground text-xs font-medium sm:mr-1">
        {t.tuner.refTonesGroup}
      </span>
      {OPEN_STRING_TONES.map((tone) => (
        <Button
          key={tone.note}
          variant="outline"
          size="sm"
          className="h-11 w-11 p-0 font-mono text-sm font-bold tabular-nums"
          onClick={() => player.playNote(tone.freq, 1800)}
          aria-label={`${t.tuner.playRefTone} ${tone.note}`}
        >
          {tone.label}
        </Button>
      ))}
    </div>
  )
}
