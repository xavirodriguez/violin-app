'use client'

import { useCallback } from 'react'
import { toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CurriculumMap } from '@/components/curriculum/curriculum-map'
import { ExerciseLibrary } from './exercise-library'
import { usePracticeStore } from '@/stores/practice-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import type { Exercise } from '@/lib/domain/exercise'

interface ExercisesScreenProps {
  onOpenPractice: () => void
}

/**
 * Exercises destination: the exercise library and the learning path behind internal tabs.
 * Selecting an exercise or lesson loads it into the practice store and opens Practice.
 */
export function ExercisesScreen({ onOpenPractice }: ExercisesScreenProps) {
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).exercises
  const selectedId = usePracticeStore((s) => s.practiceState?.exercise.id)
  const loadExercise = usePracticeStore((s) => s.loadExercise)

  const handleSelectExercise = useCallback(
    (exercise: Exercise) => {
      loadExercise(exercise)
      toast.success(`${t.openInPractice}: ${exercise.name}`)
      onOpenPractice()
    },
    [loadExercise, onOpenPractice, t.openInPractice],
  )

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6 lg:p-8">
      <header className="space-y-1">
        <h2 className="text-foreground text-2xl font-bold tracking-tight text-balance">
          {t.title}
        </h2>
        <p className="text-muted-foreground text-sm leading-relaxed text-pretty sm:text-base">
          {t.subtitle}
        </p>
      </header>

      <Tabs defaultValue="library" className="gap-5">
        <TabsList aria-label={t.title} className="h-10">
          <TabsTrigger value="library">{t.tabLibrary}</TabsTrigger>
          <TabsTrigger value="curriculum">{t.tabCurriculum}</TabsTrigger>
        </TabsList>

        <TabsContent
          value="library"
          className="focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none"
        >
          <ExerciseLibrary selectedId={selectedId} onSelectExercise={handleSelectExercise} />
        </TabsContent>

        <TabsContent
          value="curriculum"
          className="focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none"
        >
          <CurriculumMap onStartExercise={onOpenPractice} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
