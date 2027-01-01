'use client'

import { Check, CheckCircle2, Clock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { Difficulty, Exercise } from '@/lib/domain/exercise'
import type { ExerciseStats } from '@/lib/domain/practice'
import { cn } from '@/lib/utils'

export interface ExerciseListItemLabels {
  difficulty: Record<Difficulty, string>
  best: string
  completed: string
  selected: string
}

interface ExerciseListItemProps {
  exercise: Exercise
  isSelected: boolean
  isCompleted: boolean
  stats?: ExerciseStats
  labels: ExerciseListItemLabels
  onChoose: () => void
}

/**
 * Selectable exercise row shared by the exercise library and the in-practice picker.
 * Shows name, difficulty, estimated duration, technique, completion and best accuracy.
 */
export function ExerciseListItem({
  exercise,
  isSelected,
  isCompleted,
  stats,
  labels,
  onChoose,
}: ExerciseListItemProps) {
  return (
    <button
      type="button"
      onClick={onChoose}
      aria-current={isSelected ? 'true' : undefined}
      className={cn(
        'hover:bg-muted/60 focus-visible:ring-ring flex w-full items-center justify-between gap-4 rounded-lg border px-4 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none',
        isSelected ? 'border-primary bg-primary/10' : 'border-border/60 bg-card',
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-foreground truncate font-semibold">{exercise.name}</span>
          {isSelected && (
            <span className="text-primary inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold tracking-wide uppercase">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {labels.selected}
            </span>
          )}
          {isCompleted && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold tracking-wide text-green-400 uppercase">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {labels.completed}
            </span>
          )}
        </div>
        <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="outline" className="text-[11px] font-normal">
            {labels.difficulty[exercise.difficulty]}
          </Badge>
          {exercise.estimatedDuration && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {exercise.estimatedDuration}
            </span>
          )}
          <span className="truncate">{exercise.technicalTechnique}</span>
        </div>
      </div>

      {stats && (
        <div className="shrink-0 text-right">
          <div className="text-muted-foreground text-[10px] uppercase">{labels.best}</div>
          <div className="text-foreground font-mono text-sm font-bold tabular-nums">
            {stats.bestAccuracy.toFixed(0)}%
          </div>
        </div>
      )}
    </button>
  )
}
