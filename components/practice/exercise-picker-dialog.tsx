'use client'

import { Music } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  ExerciseListItem,
  type ExerciseListItemLabels,
} from '@/components/exercises/exercise-list-item'
import { useExerciseLibrary } from '@/hooks/use-exercise-library'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import type { Exercise } from '@/lib/domain/exercise'

interface ExercisePickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedId?: string
  onSelect: (exercise: Exercise) => void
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
  const translations = useTranslation(language)
  const copy = translations.practice
  const t = translations.exercises
  const library = useExerciseLibrary()

  const labels: ExerciseListItemLabels = {
    difficulty: {
      Beginner: t.filterBeginner,
      Intermediate: t.filterIntermediate,
      Advanced: t.filterAdvanced,
    },
    best: t.best,
    completed: t.completed,
    selected: t.selected,
  }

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
            aria-label={t.difficultyFilter}
            value={library.difficultyFilter}
            onValueChange={(v) => v && library.setDifficultyFilter(v)}
            variant="outline"
            size="sm"
            className="mt-3 flex-wrap justify-start"
          >
            <ToggleGroupItem value="all">{t.filterAll}</ToggleGroupItem>
            <ToggleGroupItem value="beginner">{t.filterBeginner}</ToggleGroupItem>
            <ToggleGroupItem value="intermediate">{t.filterIntermediate}</ToggleGroupItem>
            <ToggleGroupItem value="advanced">{t.filterAdvanced}</ToggleGroupItem>
          </ToggleGroup>
        </DialogHeader>

        <ScrollArea className="max-h-[55vh] flex-1 overscroll-contain px-4 py-3">
          {library.filtered.length === 0 ? (
            <div className="text-muted-foreground py-12 text-center text-sm">{t.empty}</div>
          ) : (
            <ul className="space-y-1.5 pb-2">
              {library.filtered.map((exercise) => (
                <li key={exercise.id}>
                  <ExerciseListItem
                    exercise={exercise}
                    isSelected={exercise.id === selectedId}
                    isCompleted={library.completedIds.includes(exercise.id)}
                    stats={library.exerciseStats[exercise.id]}
                    labels={labels}
                    onChoose={() => handleChoose(exercise)}
                  />
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
