'use client'

import { CheckCircle2, AlertTriangle, Info } from 'lucide-react'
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
    <div className="space-y-4" aria-live="polite">
      <div className="flex min-h-[180px] flex-col items-center justify-center">
        {!isPlaying ? (
          <WaitingState status={status} targetNote={targetNote} copy={copy} />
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
}: {
  status: string
  targetNote: string
  copy: PracticeCopy
}) {
  if (status === 'listening' || status === 'validating' || status === 'correct') {
    return (
      <div className="text-center">
        <div className="mb-3 text-5xl" aria-hidden="true">
          🎻
        </div>
        <div className="text-muted-foreground text-2xl font-medium">
          {copy.playTarget} <span className="text-foreground font-mono font-bold">{targetNote}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-1.5 text-center">
      <div className="text-foreground font-mono text-5xl font-bold tabular-nums">{targetNote}</div>
      <div className="text-muted-foreground text-sm">{copy.firstNoteHint}</div>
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
  } = props

  if (!isCorrectNote) {
    return (
      <WrongNoteFeedback
        detectedNote={detectedPitchName!}
        targetNote={targetNote}
        copy={copy}
      />
    )
  }

  if (isInTune && isCorrectNote) {
    const holdProgress = Math.min(100, (holdDuration / requiredHoldTime) * 100)
    return <PerfectFeedback holdProgress={holdProgress} copy={copy} />
  }

  return <AdjustmentFeedback centsOff={centsOff!} copy={copy} />
}

function PerfectFeedback({
  holdProgress = 0,
  copy,
}: {
  holdProgress?: number
  copy: PracticeCopy
}) {
  return (
    <div className="relative text-center">
      <CheckCircle2
        className="mx-auto mb-3 h-20 w-20 text-[var(--pitch-perfect)]"
        aria-hidden="true"
      />
      {holdProgress > 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <svg className="h-28 w-28 -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
            <circle
              cx="80"
              cy="80"
              r="70"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-green-500/20"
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
      <div className="text-3xl font-bold text-[var(--pitch-perfect)] text-balance">
        {copy.perfect}
      </div>
    </div>
  )
}

function AdjustmentFeedback({ centsOff, copy }: { centsOff: number; copy: PracticeCopy }) {
  const isAlmost = Math.abs(centsOff) < 15
  const colorVar = isAlmost ? 'var(--pitch-close-flat)' : 'var(--pitch-very-flat)'
  const directionIcon = centsOff > 0 ? '↓' : '↑'
  const statusText = isAlmost ? copy.almost : copy.adjust
  const tipText = centsOff > 0 ? copy.moveDown : copy.moveUp

  return (
    <div className="text-center">
      <div className="mb-2 text-7xl font-bold" style={{ color: colorVar }} aria-hidden="true">
        {directionIcon}
      </div>
      <div className="text-3xl font-semibold text-balance" style={{ color: colorVar }}>
        {statusText}
      </div>
      <div className="text-muted-foreground mt-1.5 text-lg">{tipText}</div>
    </div>
  )
}

function WrongNoteFeedback({
  detectedNote,
  targetNote,
  copy,
}: {
  detectedNote: string
  targetNote: string
  copy: PracticeCopy
}) {
  return (
    <div className="text-center">
      <AlertTriangle
        className="mx-auto mb-3 h-20 w-20 text-[var(--pitch-close-flat)]"
        aria-hidden="true"
      />
      <div className="mb-2 text-2xl font-bold text-[var(--pitch-close-flat)] text-balance">
        {copy.wrongNote}
      </div>
      <div className="text-muted-foreground text-base">
        {copy.playing}: <span className="text-foreground font-mono font-semibold">{detectedNote}</span>
      </div>
      <div className="text-muted-foreground text-base">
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
    return { container: 'border-red-500/20 bg-red-500/10', icon: 'text-red-400' }
  }
  if (severity === 2) {
    return { container: 'border-yellow-500/20 bg-yellow-500/10', icon: 'text-yellow-400' }
  }
  return { container: 'border-blue-500/20 bg-blue-500/10', icon: 'text-blue-400' }
}
