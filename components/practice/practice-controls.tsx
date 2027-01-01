'use client'

import { Pause, Play, SlidersHorizontal, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PracticeStatus } from '@/lib/domain/practice'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface PracticeControlsProps {
  status: PracticeStatus
  hasExercise: boolean
  /** Idle with progress already made: the next start action resumes the session. */
  isPaused: boolean
  isMetronomeActive?: boolean
  onStart: () => void
  onPause: () => void
  onStop: () => void
  onOpenOptions: () => void
}

function isPracticeActive(status: PracticeStatus): boolean {
  return status === 'listening' || status === 'validating' || status === 'correct'
}

/**
 * Essential session transport. Start / pause / resume / end stay visible at all times;
 * secondary tools live behind the options button.
 */
export function PracticeControls({
  status,
  hasExercise,
  isPaused,
  isMetronomeActive = false,
  onStart,
  onPause,
  onStop,
  onOpenOptions,
}: PracticeControlsProps) {
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice
  const isActive = isPracticeActive(status)

  return (
    <div className="flex shrink-0 items-center gap-2" data-testid="practice-controls">
      {isActive ? (
        <>
          <Button
            onClick={onPause}
            variant="outline"
            className="h-11 min-w-0 flex-1 gap-1.5 text-sm font-semibold"
          >
            <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{copy.pauseLabel}</span>
          </Button>
          <Button
            onClick={onStop}
            variant="destructive"
            className="h-11 min-w-0 flex-1 gap-1.5 text-sm font-semibold"
          >
            <Square className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{copy.endSession}</span>
          </Button>
        </>
      ) : (
        <>
          <Button
            onClick={onStart}
            disabled={!hasExercise}
            className="h-11 min-w-0 flex-1 gap-1.5 px-4 text-sm font-semibold"
          >
            <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{isPaused ? copy.resumeLabel : copy.start}</span>
            <kbd className="bg-primary-foreground/20 ml-1 hidden rounded px-1 font-mono text-[10px] lg:inline">
              {copy.spaceKey}
            </kbd>
          </Button>
          {isPaused && (
            <Button
              onClick={onStop}
              variant="outline"
              aria-label={copy.endSession}
              className="h-11 gap-1.5 px-3 text-sm"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{copy.endSession}</span>
            </Button>
          )}
        </>
      )}

      <Button
        onClick={onOpenOptions}
        variant="outline"
        size="icon"
        className="relative h-11 w-11 shrink-0"
        aria-label={copy.optionsOpen}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        {isMetronomeActive && (
          <span
            className="bg-primary absolute top-2 right-2 h-1.5 w-1.5 rounded-full"
            aria-hidden="true"
          />
        )}
      </Button>
    </div>
  )
}

export function PausedBadge({ className }: { className?: string }) {
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice
  return (
    <span
      className={cn(
        'bg-muted text-muted-foreground inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
        className,
      )}
    >
      {copy.pausedBadge}
    </span>
  )
}
