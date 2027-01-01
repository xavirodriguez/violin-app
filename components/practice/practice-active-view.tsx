'use client'

import { Card } from '@/components/ui/card'
import { PracticeFeedback } from '@/components/practice-feedback'
import { ViolinFingerboard } from '@/components/ui/violin-fingerboard'
import type { TargetNote, DetectedNote } from '@/lib/domain/practice'
import type { Observation } from '@/lib/technique-types'

const DEFAULT_CENTS_TOLERANCE = 25

/**
 * Performance panel: compact live feedback plus the fingerboard.
 * The fingerboard stays visible in every mode (including focus/zen mode) so the
 * target string and finger position are never hidden.
 */
export function PracticeActiveView({
  status,
  targetNote,
  targetPitchName,
  lastDetectedNote,
  liveObservations,
  holdDuration,
  perfectNoteStreak,
  centsTolerance = DEFAULT_CENTS_TOLERANCE,
}: {
  status: string
  targetNote: TargetNote | undefined
  targetPitchName: string | undefined
  lastDetectedNote: DetectedNote | undefined
  liveObservations?: Observation[]
  holdDuration?: number
  perfectNoteStreak?: number
  zenMode?: boolean
  centsTolerance?: number
}) {
  if (status === 'completed' || !targetNote || !targetPitchName) return null

  return (
    <div className="split:min-h-0 split:flex-1 flex shrink-0 flex-col gap-2">
      <Card className="shrink-0 px-3 py-2 sm:px-4">
        <PracticeFeedback
          compact
          targetNote={targetPitchName}
          detectedPitchName={lastDetectedNote?.pitch}
          centsOff={lastDetectedNote?.cents}
          status={status}
          liveObservations={liveObservations}
          holdDuration={holdDuration}
          requiredHoldTime={500}
          perfectNoteStreak={perfectNoteStreak}
          centsTolerance={centsTolerance}
        />
      </Card>
      <Card
        data-testid="fingerboard-card"
        className="flex min-h-0 flex-1 items-center justify-center p-2 sm:p-3"
      >
        <ViolinFingerboard
          targetNote={targetPitchName}
          detectedPitchName={lastDetectedNote?.pitch}
          centsDeviation={lastDetectedNote?.cents}
          centsTolerance={centsTolerance}
        />
      </Card>
    </div>
  )
}
