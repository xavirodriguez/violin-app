'use client'

import { Card } from '@/components/ui/card'
import { PracticeFeedback } from '@/components/practice-feedback'
import { ViolinFingerboard } from '@/components/ui/violin-fingerboard'
import type { TargetNote, DetectedNote } from '@/lib/domain/practice'
import type { Observation } from '@/lib/technique-types'

const DEFAULT_CENTS_TOLERANCE = 25

/**
 * View displaying real-time feedback and fingerboard visualization during practice.
 */
export function PracticeActiveView({
  status,
  targetNote,
  targetPitchName,
  lastDetectedNote,
  liveObservations,
  holdDuration,
  perfectNoteStreak,
  zenMode,
  centsTolerance = DEFAULT_CENTS_TOLERANCE,
}: {
  status: string
  targetNote: TargetNote | undefined
  targetPitchName: string | undefined
  lastDetectedNote: DetectedNote | undefined
  liveObservations?: Observation[]
  holdDuration?: number
  perfectNoteStreak?: number
  zenMode: boolean
  centsTolerance?: number
}) {
  if (status === 'completed' || !targetNote || !targetPitchName) return <></>

  return (
    <div
      className={
        zenMode
          ? 'grid grid-cols-1 gap-4'
          : 'grid grid-cols-1 items-stretch gap-4 md:grid-cols-2'
      }
    >
      <Card className="flex min-h-[210px] flex-col justify-center p-5 md:p-6">
        <PracticeFeedback
          targetNote={targetPitchName}
          detectedPitchName={lastDetectedNote?.pitch}
          centsOff={lastDetectedNote?.cents}
          status={status}
          liveObservations={liveObservations}
          holdDuration={holdDuration}
          requiredHoldTime={500}
          perfectNoteStreak={perfectNoteStreak}
        />
      </Card>
      {!zenMode && (
        <Card className="flex min-h-[210px] flex-col justify-center p-5 md:p-6">
          <ViolinFingerboard
            targetNote={targetPitchName}
            detectedPitchName={lastDetectedNote?.pitch}
            centsDeviation={lastDetectedNote?.cents}
            centsTolerance={centsTolerance}
          />
        </Card>
      )}
    </div>
  )
}
