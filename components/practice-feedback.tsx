'use client'

import { CheckCircle2, AlertTriangle, Info, Music2 } from 'lucide-react'
import { Observation } from '@/lib/technique-types'
import { translateObservation } from '@/lib/curriculum/observation-translator'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'

/**
 * Props for the {@link PracticeFeedback} component.
 *
 * @public
 */
export interface PracticeFeedbackProps {
  targetNote: string
  detectedPitchName: string | undefined
  centsOff: number | undefined
  status: string
  centsTolerance?: number
  liveObservations?: Observation[]
  holdDuration?: number
  requiredHoldTime?: number
  perfectNoteStreak?: number
  /** Tightens spacing and icon sizes for the side performance panel. */
  compact?: boolean
}

/**
 * Real-time pedagogical feedback with fixed minimum height (zero CLS)
 * and full respect for `showTechnicalDetails`, `feedbackLevel`, and `language`.
 */
export function PracticeFeedback(props: PracticeFeedbackProps) {
  const {
    targetNote,
    detectedPitchName,
    centsOff,
    status,
    centsTolerance = 10,
    liveObservations = [],
    perfectNoteStreak,
    holdDuration,
    requiredHoldTime,
    compact = false,
  } = props

  const language = usePreferencesStore((s) => s.language)
  const showTechnicalDetails = usePreferencesStore((s) => s.showTechnicalDetails)
  const feedbackLevel = usePreferencesStore((s) => s.feedbackLevel)
  const copy = useTranslation(language).practice

  const isInTune = centsOff !== undefined && Math.abs(centsOff) < centsTolerance
  const isPlaying = !!(detectedPitchName && detectedPitchName !== '')
  const isCorrectNote = detectedPitchName === targetNote
  const shouldShowTechnical = showTechnicalDetails || feedbackLevel === 'advanced'

  return (
    <div className={compact ? 'space-y-2' : 'space-y-4'} aria-live="polite">
      <div
        className={
          compact
            ? 'flex min-h-20 flex-col items-center justify-center [@media(max-height:620px)]:min-h-12'
            : 'flex min-h-44 flex-col items-center justify-center'
        }
      >
        {!isPlaying ? (
          <WaitingState status={status} targetNote={targetNote} copy={copy} compact={compact} />
        ) : (
          <ActiveFeedback
            targetNote={targetNote}
            detectedPitchName={detectedPitchName}
            centsOff={centsOff}
            isCorrectNote={isCorrectNote}
            isInTune={isInTune}
            perfectNoteStreak={perfectNoteStreak}
            holdDuration={holdDuration}
            requiredHoldTime={requiredHoldTime}
            copy={copy}
            compact={compact}
          />
        )}
      </div>

      {shouldShowTechnical && (
        <TechnicalDetails
          isPlaying={isPlaying}
          centsOff={centsOff}
          centsTolerance={centsTolerance}
          copy={copy}
        />
      )}

      <LiveObservationsList observations={liveObservations} copy={copy} />
    </div>
  )
}

type PracticeCopy = ReturnType<typeof useTranslation>['practice']

function WaitingState({
  status,
  targetNote,
  copy,
  compact,
}: {
  status: string
  targetNote: string
  copy: PracticeCopy
  compact: boolean
}) {
  if (status === 'listening' || status === 'validating' || status === 'correct') {
    return (
      <div className="flex items-center gap-2 text-center">
        <Music2
          className={
            compact ? 'text-muted-foreground h-5 w-5' : 'text-muted-foreground mb-1 h-7 w-7'
          }
          aria-hidden="true"
        />
        <div
          className={
            compact
              ? 'text-muted-foreground text-base font-medium'
              : 'text-muted-foreground text-2xl font-medium'
          }
        >
          {copy.playTarget}{' '}
          <span className="text-foreground font-mono font-bold">{targetNote}</span>
        </div>
      </div>
    )
  }

  return (
    <div className={compact ? 'space-y-0.5 text-center' : 'space-y-1.5 text-center'}>
      <div
        className={
          compact
            ? 'text-foreground font-mono text-4xl font-bold tabular-nums'
            : 'text-foreground font-mono text-5xl font-bold tabular-nums'
        }
      >
        {targetNote}
      </div>
      <div
        className={
          compact
            ? 'text-muted-foreground text-xs [@media(max-height:620px)]:hidden'
            : 'text-muted-foreground text-sm'
        }
      >
        {copy.firstNoteHint}
      </div>
    </div>
  )
}

function ActiveFeedback(props: {
  targetNote: string
  detectedPitchName: string | undefined
  centsOff: number | undefined
  isCorrectNote: boolean
  isInTune: boolean
  perfectNoteStreak?: number
  holdDuration?: number
  requiredHoldTime?: number
  copy: PracticeCopy
  compact: boolean
}) {
  const {
    targetNote,
    detectedPitchName,
    centsOff,
    isCorrectNote,
    isInTune,
    holdDuration = 0,
    requiredHoldTime = 300,
    copy,
    compact,
  } = props

  if (!isCorrectNote) {
    return (
      <WrongNoteFeedback
        detectedNote={detectedPitchName!}
        targetNote={targetNote}
        copy={copy}
        compact={compact}
      />
    )
  }

  if (isInTune && isCorrectNote) {
    const holdProgress = Math.min(100, (holdDuration / requiredHoldTime) * 100)
    return <PerfectFeedback holdProgress={holdProgress} copy={copy} compact={compact} />
  }

  return <AdjustmentFeedback centsOff={centsOff!} copy={copy} compact={compact} />
}

function PerfectFeedback({
  holdProgress = 0,
  copy,
  compact,
}: {
  holdProgress?: number
  copy: PracticeCopy
  compact: boolean
}) {
  return (
    <div className="relative text-center">
      <CheckCircle2
        className={
          compact
            ? 'mx-auto mb-0.5 h-10 w-10 text-[var(--pitch-perfect)]'
            : 'mx-auto mb-3 h-20 w-20 text-[var(--pitch-perfect)]'
        }
        aria-hidden="true"
      />
      {holdProgress > 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <svg
            className={compact ? 'h-14 w-14 -rotate-90' : 'h-28 w-28 -rotate-90'}
            viewBox="0 0 160 160"
            aria-hidden="true"
          >
            <circle
              cx="80"
              cy="80"
              r="70"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-[var(--pitch-perfect)] opacity-25"
            />
            <circle
              cx="80"
              cy="80"
              r="70"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeDasharray={440}
              strokeDashoffset={440 - (440 * holdProgress) / 100}
              className="text-[var(--pitch-perfect)] transition-[stroke-dashoffset] duration-150 motion-reduce:transition-none"
            />
          </svg>
        </div>
      )}
      <div
        className={
          compact
            ? 'text-xl font-bold text-balance text-[var(--pitch-perfect)]'
            : 'text-3xl font-bold text-balance text-[var(--pitch-perfect)]'
        }
      >
        {copy.perfect}
      </div>
    </div>
  )
}

function AdjustmentFeedback({
  centsOff,
  copy,
  compact,
}: {
  centsOff: number
  copy: PracticeCopy
  compact: boolean
}) {
  const isAlmost = Math.abs(centsOff) < 15
  const colorVar = isAlmost ? 'var(--pitch-close-flat)' : 'var(--pitch-very-flat)'
  const directionIcon = centsOff > 0 ? '↓' : '↑'
  const statusText = isAlmost ? copy.almost : copy.adjust
  const tipText = centsOff > 0 ? copy.moveDown : copy.moveUp

  return (
    <div className="text-center">
      <div
        className={compact ? 'text-4xl leading-none font-bold' : 'mb-2 text-7xl font-bold'}
        style={{ color: colorVar }}
        aria-hidden="true"
      >
        {directionIcon}
      </div>
      <div
        className={
          compact ? 'text-xl font-semibold text-balance' : 'text-3xl font-semibold text-balance'
        }
        style={{ color: colorVar }}
      >
        {statusText}
      </div>
      <div
        className={
          compact ? 'text-muted-foreground text-sm' : 'text-muted-foreground mt-1.5 text-lg'
        }
      >
        {tipText}
      </div>
    </div>
  )
}

function WrongNoteFeedback({
  detectedNote,
  targetNote,
  copy,
  compact,
}: {
  detectedNote: string
  targetNote: string
  copy: PracticeCopy
  compact: boolean
}) {
  return (
    <div className="text-center">
      <AlertTriangle
        className={
          compact
            ? 'mx-auto mb-1 h-9 w-9 text-[var(--pitch-close-flat)]'
            : 'mx-auto mb-3 h-20 w-20 text-[var(--pitch-close-flat)]'
        }
        aria-hidden="true"
      />
      <div
        className={
          compact
            ? 'text-lg font-bold text-balance text-[var(--pitch-close-flat)]'
            : 'mb-2 text-2xl font-bold text-balance text-[var(--pitch-close-flat)]'
        }
      >
        {copy.wrongNote}
      </div>
      <div
        className={compact ? 'text-muted-foreground text-xs' : 'text-muted-foreground text-base'}
      >
        {copy.playing}:{' '}
        <span className="text-foreground font-mono font-semibold">{detectedNote}</span>
      </div>
      <div
        className={compact ? 'text-muted-foreground text-xs' : 'text-muted-foreground text-base'}
      >
        {copy.needed}: <span className="text-foreground font-mono font-semibold">{targetNote}</span>
      </div>
    </div>
  )
}

function TechnicalDetails(props: {
  isPlaying: boolean
  centsOff: number | undefined
  centsTolerance: number
  copy: PracticeCopy
}) {
  const { isPlaying, centsOff, centsTolerance, copy } = props
  if (!isPlaying || centsOff === undefined) return null

  return (
    <div className="bg-muted/30 border-border mx-auto flex max-w-xs justify-center gap-8 rounded-lg border px-4 py-2 text-sm">
      <MetricDisplay
        label={copy.deviation}
        value={`${centsOff > 0 ? '+' : ''}${centsOff.toFixed(1)}¢`}
      />
      <MetricDisplay label={copy.tolerance} value={`±${centsTolerance}¢`} />
    </div>
  )
}

function MetricDisplay({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className="text-foreground font-mono text-base font-semibold tabular-nums">{value}</div>
    </div>
  )
}

function LiveObservationsList({
  observations,
  copy,
}: {
  observations: Observation[]
  copy: PracticeCopy
}) {
  if (observations.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="text-muted-foreground flex items-center gap-2 text-sm font-semibold">
        <Info className="h-4 w-4" aria-hidden="true" />
        <span>{copy.liveFeedback}</span>
      </div>
      {observations.slice(0, 2).map((obs, idx) => (
        <ObservationItem key={idx} observation={obs} />
      ))}
    </div>
  )
}

function ObservationItem({ observation }: { observation: Observation }) {
  const { severity, friendlyTitle, remedyTip } = translateObservation(observation)
  const styles = getObservationStyles(severity)

  return (
    <div className={`rounded-lg border p-3 transition-colors duration-200 ${styles.container}`}>
      <div className="flex items-start gap-3">
        <AlertTriangle className={`h-5 w-5 shrink-0 ${styles.icon}`} aria-hidden="true" />
        <div className="flex-1">
          <div className="text-foreground text-sm font-bold">{friendlyTitle}</div>
          <div className="text-muted-foreground mt-1 text-xs">{remedyTip}</div>
        </div>
      </div>
    </div>
  )
}

function getObservationStyles(severity: number) {
  if (severity === 3) {
    return { container: 'border-destructive/30 bg-destructive/10', icon: 'text-destructive' }
  }
  if (severity === 2) {
    return {
      container: 'border-[var(--pitch-close-flat)]/30 bg-[var(--pitch-close-flat)]/10',
      icon: 'text-[var(--pitch-close-flat)]',
    }
  }
  return {
    container: 'border-primary/30 bg-primary/10',
    icon: 'text-primary',
  }
}
