'use client'

import { Music, Clock, Check } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Badge } from '@/components/ui/badge'
import { useExerciseLibrary } from '@/hooks/use-exercise-library'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import type { Exercise } from '@/lib/domain/exercise'
import type { ExerciseStats } from '@/lib/domain/practice'
import { cn } from '@/lib/utils'

interface ExercisePickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedId?: string
  onSelect: (exercise: Exercise) => void
}

type PracticeCopy = ReturnType<typeof useTranslation>['practice']

function localizeDifficulty(difficulty: string, copy: PracticeCopy): string {
  const key = difficulty.toLowerCase()
  if (key === 'beginner') return copy.pickerBeginner
  if (key === 'intermediate') return copy.pickerIntermediate
  if (key === 'advanced') return copy.pickerAdvanced
  return difficulty
}

/**
 * Lightweight exercise picker dialog without heavy per-card OSMD rendering.
 * Selecting an exercise loads it immediately in one click.
 */
export function ExercisePickerDialog({
  open,
  onOpenChange,
  selectedId,
  onSelect,
}: ExercisePickerDialogProps) {
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice
  const library = useExerciseLibrary()

  const handleChoose = (exercise: Exercise) => {
    onSelect(exercise)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col overflow-hidden overscroll-contain p-0">
        <DialogHeader className="border-border border-b px-6 pt-6 pb-4">
          <DialogTitle className="flex items-center gap-2 text-xl text-balance">
            <Music className="text-primary h-5 w-5" aria-hidden="true" />
            {copy.pickerTitle}
          </DialogTitle>
          <DialogDescription>{copy.pickerDesc}</DialogDescription>

          <ToggleGroup
            type="single"
            value={library.difficultyFilter}
            onValueChange={(v) => v && library.setDifficultyFilter(v)}
            variant="outline"
            size="sm"
            className="mt-3 flex-wrap justify-start"
          >
            <ToggleGroupItem value="all">{copy.pickerAll}</ToggleGroupItem>
            <ToggleGroupItem value="beginner">{copy.pickerBeginner}</ToggleGroupItem>
            <ToggleGroupItem value="intermediate">{copy.pickerIntermediate}</ToggleGroupItem>
            <ToggleGroupItem value="advanced">{copy.pickerAdvanced}</ToggleGroupItem>
          </ToggleGroup>
        </DialogHeader>

        <ScrollArea className="max-h-[55vh] flex-1 overscroll-contain px-4 py-3">
          {library.filtered.length === 0 ? (
            <div className="text-muted-foreground py-12 text-center text-sm">
              {copy.pickerEmpty}
            </div>
          ) : (
            <div className="space-y-1.5 pb-2">
              {library.filtered.map((exercise) => (
                <ExercisePickerRow
                  key={exercise.id}
                  exercise={exercise}
                  isSelected={exercise.id === selectedId}
                  stats={library.exerciseStats[exercise.id]}
                  copy={copy}
                  onChoose={() => handleChoose(exercise)}
                />
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}

function ExercisePickerRow({
  exercise,
  isSelected,
  stats,
  copy,
  onChoose,
}: {
  exercise: Exercise
  isSelected: boolean
  stats?: ExerciseStats
  copy: PracticeCopy
  onChoose: () => void
}) {
  return (
    <button
      type="button"
      onClick={onChoose}
      className={cn(
        'hover:bg-muted/60 focus-visible:ring-ring flex w-full items-center justify-between gap-4 rounded-lg border px-4 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none',
        isSelected ? 'border-primary bg-primary/10' : 'border-border/60 bg-card',
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-foreground truncate font-semibold">{exercise.name}</span>
          {isSelected && <Check className="text-primary h-4 w-4 shrink-0" aria-hidden="true" />}
        </div>
        <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="outline" className="text-[11px] font-normal">
            {localizeDifficulty(exercise.difficulty, copy)}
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
          <div className="text-muted-foreground text-[10px] uppercase">{copy.pickerBest}</div>
          <div className="text-foreground font-mono text-sm font-bold tabular-nums">
            {stats.bestAccuracy.toFixed(0)}%
          </div>
        </div>
      )}
    </button>
  )
}
