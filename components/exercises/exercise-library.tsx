'use client'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ExerciseListItem, type ExerciseListItemLabels } from './exercise-list-item'
import { useExerciseLibrary } from '@/hooks/use-exercise-library'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import type { Exercise } from '@/lib/domain/exercise'

interface ExerciseLibraryProps {
  selectedId?: string
  onSelectExercise: (exercise: Exercise) => void
}

/**
 * Filterable catalog of every available exercise.
 * Purely a selection surface: choosing an exercise hands it to the caller to load into Practice.
 */
export function ExerciseLibrary({ selectedId, onSelectExercise }: ExerciseLibraryProps) {
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).exercises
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

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h3 className="text-foreground text-xl font-bold tracking-tight text-balance">
            {t.libraryTitle}
          </h3>
          <p className="text-muted-foreground text-sm leading-relaxed">{t.librarySubtitle}</p>
        </div>

        <div className="space-y-1.5">
          <p
            id="exercise-difficulty-filter"
            className="text-muted-foreground text-xs font-semibold tracking-wider uppercase"
          >
            {t.difficultyFilter}
          </p>
          <ToggleGroup
            type="single"
            aria-labelledby="exercise-difficulty-filter"
            value={library.difficultyFilter}
            onValueChange={(value) => value && library.setDifficultyFilter(value)}
            variant="outline"
            size="sm"
            className="flex-wrap justify-start"
          >
            <ToggleGroupItem value="all">{t.filterAll}</ToggleGroupItem>
            <ToggleGroupItem value="beginner">{t.filterBeginner}</ToggleGroupItem>
            <ToggleGroupItem value="intermediate">{t.filterIntermediate}</ToggleGroupItem>
            <ToggleGroupItem value="advanced">{t.filterAdvanced}</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <p className="text-muted-foreground text-sm tabular-nums" aria-live="polite">
        {t.resultCount.replace('{count}', String(library.filtered.length))}
      </p>

      {library.filtered.length === 0 ? (
        <p
          role="status"
          className="text-muted-foreground border-border rounded-lg border border-dashed px-4 py-12 text-center text-sm"
        >
          {t.empty}
        </p>
      ) : (
        <ul aria-label={t.listLabel} className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {library.filtered.map((exercise) => (
            <li key={exercise.id}>
              <ExerciseListItem
                exercise={exercise}
                isSelected={exercise.id === selectedId}
                isCompleted={library.completedIds.includes(exercise.id)}
                stats={library.exerciseStats[exercise.id]}
                labels={labels}
                onChoose={() => onSelectExercise(exercise)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
