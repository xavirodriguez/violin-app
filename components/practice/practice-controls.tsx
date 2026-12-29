'use client'

import { Play, Square, RotateCcw, Volume2, Timer, Headphones, ListMusic } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { PracticeStatus } from '@/lib/domain/practice'
import { AudioInputMeter } from '@/components/ui/audio-input-meter'
import { usePracticeStore } from '@/stores/practice-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface PracticeControlsProps {
  status: PracticeStatus
  hasExercise: boolean
  exerciseName?: string
  indicatedBpm?: number
  onStart: () => void
  onStop: () => void
  onRestart: () => void
  onOpenExercisePicker?: () => void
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

type PracticeCopy = ReturnType<typeof useTranslation>['practice']

function isPracticeActive(status: PracticeStatus): boolean {
  return status === 'listening' || status === 'validating' || status === 'correct'
}

/**
 * Single compact horizontal control bar for Practice Studio (laptop & tablet).
 * Keeps identical vertical height between ready and active states to prevent layout shift.
 */
export function PracticeControls(props: PracticeControlsProps) {
  const {
    status,
    hasExercise,
    exerciseName,
    indicatedBpm = 60,
    onStart,
    onStop,
    onRestart,
    onOpenExercisePicker,
    onPlayReference,
    isReferencePlaying,
    onToggleMetronome,
    isMetronomeActive,
    visualBeat,
    bpm,
    onBpmChange,
    currentNoteIndex,
    totalNotes,
  } = props

  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice
  const analyser = usePracticeStore((s) => s.analyser)
  const isActive = isPracticeActive(status)

  return (
    <Card className="border-border bg-card px-4 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <PrimaryActionButton
            status={status}
            disabled={!hasExercise}
            copy={copy}
            onStart={onStart}
            onStop={onStop}
            onRestart={onRestart}
          />

          <Button
            onClick={onPlayReference}
            size="sm"
            variant="outline"
            className="h-9 gap-1.5"
            disabled={!hasExercise}
          >
            <Volume2
              className={cn('h-4 w-4', isReferencePlaying && 'text-primary')}
              aria-hidden="true"
            />
            <span>{isReferencePlaying ? copy.stopListen : copy.listen}</span>
          </Button>

          <MetronomeTempoControl
            bpm={bpm}
            indicatedBpm={indicatedBpm}
            isMetronomeActive={!!isMetronomeActive}
            visualBeat={!!visualBeat}
            disabled={!hasExercise}
            copy={copy}
            onToggleMetronome={onToggleMetronome}
            onBpmChange={onBpmChange}
          />
        </div>

        <div className="flex min-w-0 items-center gap-3">
          {isActive && (
            <div className="hidden w-24 lg:block">
              <AudioInputMeter analyser={analyser} label={copy.input} />
            </div>
          )}

          {hasExercise && (
            <span className="text-muted-foreground font-mono text-xs font-medium tabular-nums">
              {Math.min(currentNoteIndex + 1, totalNotes)} / {totalNotes}
            </span>
          )}

          {onOpenExercisePicker && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenExercisePicker}
              className="h-9 max-w-[220px] gap-1.5"
              title={exerciseName}
            >
              <ListMusic className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{exerciseName ?? copy.change}</span>
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

function PrimaryActionButton({
  status,
  disabled,
  copy,
  onStart,
  onStop,
  onRestart,
}: {
  status: PracticeStatus
  disabled: boolean
  copy: PracticeCopy
  onStart: () => void
  onStop: () => void
  onRestart: () => void
}) {
  if (isPracticeActive(status)) {
    return (
      <Button
        onClick={onStop}
        size="sm"
        variant="destructive"
        className="h-9 gap-1.5 px-4 font-semibold"
      >
        <Square className="h-3.5 w-3.5" aria-hidden="true" />
        {copy.stop}
      </Button>
    )
  }

  if (status === 'completed') {
    return (
      <Button onClick={onRestart} size="sm" className="h-9 gap-1.5 px-4 font-semibold">
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        {copy.again}
      </Button>
    )
  }

  return (
    <Button
      onClick={onStart}
      size="sm"
      className="h-9 gap-1.5 px-4 font-semibold"
      disabled={disabled}
    >
      <Play className="h-3.5 w-3.5" aria-hidden="true" />
      {copy.start}
      <kbd className="bg-primary-foreground/20 ml-1 hidden rounded px-1 font-mono text-[10px] sm:inline">
        {copy.spaceKey}
      </kbd>
    </Button>
  )
}

function MetronomeTempoControl({
  bpm,
  indicatedBpm,
  isMetronomeActive,
  visualBeat,
  disabled,
  copy,
  onToggleMetronome,
  onBpmChange,
}: {
  bpm: number
  indicatedBpm: number
  isMetronomeActive: boolean
  visualBeat: boolean
  disabled: boolean
  copy: PracticeCopy
  onToggleMetronome?: () => void
  onBpmChange: (bpm: number) => void
}) {
  return (
    <div className="border-border bg-muted/30 flex h-9 items-center gap-2 rounded-md border px-2">
      <Button
        onClick={onToggleMetronome}
        size="sm"
        variant={isMetronomeActive ? 'default' : 'ghost'}
        className={cn(
          'h-7 gap-1 px-2 transition-colors',
          visualBeat && 'ring-primary ring-2',
        )}
        disabled={disabled}
        aria-label={copy.toggleMetronome}
        aria-pressed={isMetronomeActive}
      >
        <span
          className={cn(
            'inline-block h-2 w-2 rounded-full transition-opacity motion-reduce:transition-none',
            isMetronomeActive
              ? visualBeat
                ? 'bg-primary-foreground opacity-100'
                : 'bg-primary-foreground/40 opacity-100'
              : 'bg-muted-foreground/40',
          )}
          aria-hidden="true"
        />
        <Timer className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-mono text-xs font-semibold tabular-nums">{bpm}&nbsp;BPM</span>
      </Button>

      <Slider
        value={[bpm]}
        min={40}
        max={200}
        step={1}
        onValueChange={([val]) => onBpmChange(val)}
        className="hidden w-20 md:flex"
        aria-label={copy.tempoBpm}
      />

      <div className="hidden items-center gap-0.5 xl:flex">
        {[0.5, 0.75, 1.0].map((scale) => (
          <Button
            key={scale}
            variant="ghost"
            size="sm"
            className="h-6 px-1.5 font-mono text-[10px] tabular-nums"
            onClick={() => onBpmChange(Math.round(indicatedBpm * scale))}
          >
            {Math.round(scale * 100)}%
          </Button>
        ))}
      </div>

      {isMetronomeActive && (
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={copy.headphones}
                className="focus-visible:ring-ring rounded-sm p-0.5 text-amber-400 focus-visible:ring-2 focus-visible:outline-none"
              >
                <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-[220px] text-xs">{copy.headphones}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  )
}
