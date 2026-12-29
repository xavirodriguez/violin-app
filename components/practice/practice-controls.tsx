'use client'

import { Play, Square, RotateCcw, Volume2, Timer } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { PracticeStatus } from '@/lib/domain/practice'
import { LoopSelector } from '@/components/ui/loop-selector'
import { AudioInputMeter } from '@/components/ui/audio-input-meter'
import { usePracticeStore } from '@/stores/practice-store'

interface PracticeControlsProps {
  status: PracticeStatus
  hasExercise: boolean
  onStart: () => void
  onStop: () => void
  onRestart: () => void
  onPlayReference?: () => void
  isReferencePlaying?: boolean
  onToggleMetronome?: () => void
  isMetronomeActive?: boolean
  visualBeat?: boolean
  bpm: number
  onBpmChange: (bpm: number) => void
  progress: number
  currentNoteIndex: number
  totalNotes: number
}

/**
 * Control bar for starting, stopping, and monitoring practice progress.
 */
export function PracticeControls(props: PracticeControlsProps) {
  const {
    status,
    hasExercise,
    onStart,
    onStop,
    onRestart,
    onPlayReference,
    isReferencePlaying,
    onToggleMetronome,
    isMetronomeActive,
    visualBeat,
    bpm,
    progress,
    currentNoteIndex,
    totalNotes,
  } = props

  const analyser = usePracticeStore((s) => s.analyser)

  return (
    <Card className="sticky top-0 z-40 space-y-4 p-4 shadow-md md:relative md:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SessionActions
          status={status}
          disabled={!hasExercise}
          onStart={onStart}
          onStop={onStop}
          onRestart={onRestart}
          onPlayReference={onPlayReference}
          isReferencePlaying={isReferencePlaying}
          onToggleMetronome={onToggleMetronome}
          isMetronomeActive={isMetronomeActive}
          visualBeat={visualBeat}
          bpm={bpm}
        />

        <div className="flex items-center gap-4">
          {hasExercise && <LoopSelector />}
        </div>

        {hasExercise && (
          <div className="flex min-w-[200px] flex-col gap-2">
            <ProgressBar index={currentNoteIndex} total={totalNotes} progress={progress} />
            {(status === 'listening' || status === 'validating' || status === 'correct') && (
              <AudioInputMeter analyser={analyser} label="Input Level" />
            )}
          </div>
        )}
      </div>
    </Card>
  )
}

interface SessionActionsProps {
  status: PracticeStatus
  disabled: boolean
  onStart: () => void
  onStop: () => void
  onRestart: () => void
  onPlayReference?: () => void
  isReferencePlaying?: boolean
  onToggleMetronome?: () => void
  isMetronomeActive?: boolean
  visualBeat?: boolean
  bpm: number
}

function MetronomeButton({
  onToggleMetronome,
  isMetronomeActive,
  visualBeat,
  bpm,
  disabled,
  compact = false,
}: {
  onToggleMetronome?: () => void
  isMetronomeActive?: boolean
  visualBeat?: boolean
  bpm: number
  disabled: boolean
  compact?: boolean
}) {
  const iconClass = isMetronomeActive ? 'text-primary animate-spin' : 'h-4 w-4'
  const activeLabel = compact ? `Stop (${bpm} BPM)` : `Stop Metronome (${bpm})`
  const idleLabel = compact ? `${bpm} BPM` : `Metronome (${bpm} BPM)`

  return (
    <Button
      onClick={onToggleMetronome}
      size="lg"
      variant="outline"
      className={`gap-2 transition-colors duration-100 ${visualBeat ? 'bg-primary/20 border-primary' : ''}`}
      disabled={disabled}
    >
      <Timer className={iconClass} />
      {isMetronomeActive ? activeLabel : idleLabel}
    </Button>
  )
}

function SessionActions(props: SessionActionsProps) {
  const {
    status,
    disabled,
    onStart,
    onStop,
    onRestart,
    onPlayReference,
    isReferencePlaying,
    onToggleMetronome,
    isMetronomeActive,
    visualBeat,
    bpm,
  } = props

  const isActive = status === 'listening' || status === 'validating' || status === 'correct'

  if (isActive) {
    return (
      <div className="flex items-center gap-2">
        <Button onClick={onStop} size="lg" variant="destructive" className="gap-2">
          <Square className="h-4 w-4" /> Stop
        </Button>
        <MetronomeButton
          onToggleMetronome={onToggleMetronome}
          isMetronomeActive={isMetronomeActive}
          visualBeat={visualBeat}
          bpm={bpm}
          disabled={disabled}
          compact
        />
      </div>
    )
  }

  if (status === 'completed') {
    return (
      <Button onClick={onRestart} size="lg" className="gap-2">
        <RotateCcw className="h-4 w-4" /> Practice Again
      </Button>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={onStart} size="lg" className="gap-2" disabled={disabled}>
        <Play className="h-4 w-4" /> Start Practice
      </Button>
      <Button
        onClick={onPlayReference}
        size="lg"
        variant="outline"
        className="gap-2"
        disabled={disabled}
      >
        <Volume2 className={isReferencePlaying ? 'text-primary animate-pulse' : 'h-4 w-4'} />
        {isReferencePlaying ? 'Stop Reference' : 'Listen Reference'}
      </Button>
      <MetronomeButton
        onToggleMetronome={onToggleMetronome}
        isMetronomeActive={isMetronomeActive}
        visualBeat={visualBeat}
        bpm={bpm}
        disabled={disabled}
      />
    </div>
  )
}

interface ProgressBarProps {
  index: number
  total: number
  progress: number
}

function ProgressBar(props: ProgressBarProps) {
  const { index, total, progress } = props
  const noteDisplay = Math.min(index + 1, total)

  return (
    <div className="flex items-center gap-4">
      <div className="text-muted-foreground text-sm">
        Note {noteDisplay} of {total}
      </div>
      <div className="bg-muted h-2 w-32 overflow-hidden rounded-full">
        <div
          className="bg-primary h-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}
