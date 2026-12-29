'use client'

import { useTunerStore } from '@/stores/tuner-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { useAudioPlayer } from '@/hooks/use-audio-player'
import { cn } from '@/lib/utils'
import { AudioInputMeter } from '@/components/ui/audio-input-meter'

const STRINGS = [
  { note: 'G3', freq: 196.0 },
  { note: 'D4', freq: 293.66 },
  { note: 'A4', freq: 440.0 },
  { note: 'E5', freq: 659.25 },
] as const

type TunerLabels = ReturnType<typeof useTranslation>['tuner']

/**
 * High-contrast violin tuner display using semantic dark theme tokens, GPU-transformed
 * clamped needle, clickable open-string reference tones, and aria-live announcements.
 */
export function TunerDisplay() {
  const { state, thresholds, analyser } = useTunerStore()
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).tuner
  const player = useAudioPlayer()

  if (state.kind !== 'DETECTED' && state.kind !== 'LISTENING') return null

  const isDetected = state.kind === 'DETECTED'
  const note = isDetected ? state.note : '—'
  const cents = isDetected ? state.cents : 0
  const confidence = isDetected ? state.confidence : 0
  const feedback = getTunerFeedback(cents, isDetected, thresholds, t)

  return (
    <div className="space-y-8">
      <div role="status" className="sr-only" aria-live="polite">
        {isDetected ? `${note}: ${feedback.message}` : feedback.message}
      </div>

      <StringButtons
        activeNote={note}
        labels={t}
        onPlayTone={(freq) => player.playNote(freq, 1800)}
      />

      <TunerGauge
        note={note}
        cents={cents}
        isDetected={isDetected}
        inTuneThreshold={Math.abs(thresholds.bitLow)}
        labels={t}
      />

      <TunerFeedbackPanel
        cents={cents}
        confidence={confidence}
        isDetected={isDetected}
        feedback={feedback}
        analyser={analyser}
        language={language}
        labels={t}
      />
    </div>
  )
}

function StringButtons({
  activeNote,
  labels,
  onPlayTone,
}: {
  activeNote: string
  labels: TunerLabels
  onPlayTone: (freq: number) => void
}) {
  return (
    <div role="group" aria-label={labels.refTonesGroup} className="flex justify-center gap-3">
      {STRINGS.map((s) => (
        <button
          key={s.note}
          type="button"
          onClick={() => onPlayTone(s.freq)}
          aria-label={`${labels.playRefTone} ${s.note}`}
          aria-pressed={activeNote === s.note}
          className={cn(
            'focus-visible:ring-ring rounded-full border px-4 py-1.5 font-mono text-base font-bold tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none',
            activeNote === s.note
              ? 'border-primary bg-primary text-primary-foreground shadow-md'
              : 'border-border bg-muted/40 text-muted-foreground hover:border-primary/60 hover:text-foreground',
          )}
        >
          {s.note}
        </button>
      ))}
    </div>
  )
}

function TunerGauge({
  note,
  cents,
  isDetected,
  inTuneThreshold,
  labels,
}: {
  note: string
  cents: number
  isDetected: boolean
  inTuneThreshold: number
  labels: TunerLabels
}) {
  const clampedCents = Math.max(-50, Math.min(50, cents))
  const ratio = clampedCents / 50 // -1..1
  const needleColor = Math.abs(cents) <= inTuneThreshold ? 'bg-green-500' : 'bg-amber-400'

  return (
    <div className="relative flex flex-col items-center justify-center">
      <div className="text-foreground mb-4 font-mono text-8xl font-black tracking-tighter tabular-nums">
        {note}
      </div>

      <div className="relative flex h-24 w-full max-w-md items-end justify-center px-8">
        <div className="bg-muted absolute inset-x-8 bottom-4 h-2 rounded-full" />
        <div className="bg-primary/60 absolute bottom-2 left-1/2 h-6 w-0.5 -translate-x-1/2" />

        <div className="text-muted-foreground absolute inset-x-8 bottom-0 flex justify-between px-1 text-[10px] font-bold tracking-widest uppercase">
          <span>{labels.flat}</span>
          <span>{labels.inTune}</span>
          <span>{labels.sharp}</span>
        </div>

        {isDetected && (
          <div
            data-testid="tuner-needle"
            data-cents-ratio={ratio.toFixed(3)}
            className={cn(
              'absolute bottom-4 left-1/2 h-12 w-1 origin-bottom rounded-t-full transition-transform duration-150 ease-out motion-reduce:transition-none',
              needleColor,
            )}
            style={{
              transform: `translate3d(${ratio * 130}px, 0, 0) translateX(-50%) rotate(${ratio * 28}deg)`,
            }}
          >
            <div className="absolute -bottom-2 -left-1.5 h-4 w-4 rounded-full bg-inherit shadow-sm" />
          </div>
        )}
      </div>
    </div>
  )
}

function TunerFeedbackPanel({
  cents,
  confidence,
  isDetected,
  feedback,
  analyser,
  language,
  labels,
}: {
  cents: number
  confidence: number
  isDetected: boolean
  feedback: { message: string; color: string }
  analyser: AnalyserNode | undefined
  language: 'es' | 'en'
  labels: TunerLabels
}) {
  const isOutOfRange = isDetected && Math.abs(cents) > 50
  const prefix = isOutOfRange && cents < 0 ? '« ' : ''
  const suffix = isOutOfRange && cents > 0 ? ' »' : ''
  const sign = cents > 0 ? '+' : ''
  const pctFormatter = new Intl.NumberFormat(language, {
    style: 'percent',
    maximumFractionDigits: 0,
  })

  return (
    <div className="flex min-h-[100px] flex-col items-center justify-center space-y-3 text-center">
      <div className={cn('text-2xl font-bold text-balance', feedback.color)}>
        {prefix}
        {feedback.message}
        {suffix}
      </div>

      <div className="w-full max-w-xs pt-2">
        <AudioInputMeter analyser={analyser} label={labels.inputLevel} />
      </div>

      {isDetected && (
        <div className="text-muted-foreground flex items-center gap-2 font-mono text-sm tabular-nums">
          <span>
            {sign}
            {cents.toFixed(1)}¢
          </span>
          <span className="opacity-30" aria-hidden="true">
            |
          </span>
          <span>
            {pctFormatter.format(confidence)} {labels.match}
          </span>
        </div>
      )}
    </div>
  )
}

function getTunerFeedback(
  cents: number,
  isDetected: boolean,
  thresholds: { tooLow: number; bitLow: number; bitHigh: number; tooHigh: number },
  t: Pick<TunerLabels, 'playNote' | 'tooLow' | 'bitLow' | 'inTune' | 'bitHigh' | 'tooHigh'>,
) {
  if (!isDetected) return { message: t.playNote, color: 'text-muted-foreground' }
  if (cents < thresholds.tooLow) return { message: t.tooLow, color: 'text-red-400' }
  if (cents < thresholds.bitLow) return { message: t.bitLow, color: 'text-amber-400' }
  if (cents <= thresholds.bitHigh) return { message: t.inTune, color: 'text-green-400' }
  if (cents <= thresholds.tooHigh) return { message: t.bitHigh, color: 'text-amber-400' }
  return { message: t.tooHigh, color: 'text-red-400' }
}
