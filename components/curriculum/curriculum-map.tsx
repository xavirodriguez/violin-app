'use client'

import { useCurriculumStore } from '@/stores/curriculum-store'
import { usePracticeStore } from '@/stores/practice-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { Lesson, CurriculumUnit } from '@/lib/domain/curriculum'
import { allExercises } from '@/lib/exercises'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ChevronRight, Target, CheckCircle, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface CurriculumMapProps {
  onStartExercise?: () => void
}

/**
 * Interactive learning path that loads the chosen lesson directly into Practice Studio
 * and notifies the caller so it can open the Practice destination.
 */
export function CurriculumMap({ onStartExercise }: CurriculumMapProps) {
  const { units } = useCurriculumStore()
  const loadExercise = usePracticeStore((s) => s.loadExercise)
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).exercises

  const handleStartLesson = (lesson: Lesson) => {
    const exercise = allExercises.find((ex) => ex.id === lesson.exerciseId)
    if (exercise) {
      loadExercise(exercise)
      toast.success(`${t.openInPractice}: ${exercise.name}`)
      onStartExercise?.()
    } else {
      toast.error(lesson.title)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-10 py-2">
      <div className="space-y-1.5 text-center">
        <h3 className="text-foreground text-2xl font-bold tracking-tight text-balance">
          {t.roadmapTitle}
        </h3>
        <p className="text-muted-foreground text-sm sm:text-base">{t.roadmapSubtitle}</p>
      </div>

      <div className="relative space-y-12 px-2 sm:px-4">
        <div
          className="bg-border absolute top-0 bottom-0 left-7 w-0.5 md:left-1/2 md:-ml-px"
          aria-hidden="true"
        />

        {units.map((unit, idx) => (
          <UnitSection
            key={unit.id}
            unit={unit}
            index={idx}
            labels={t}
            onStartLesson={handleStartLesson}
          />
        ))}
      </div>
    </div>
  )
}

function UnitSection({
  unit,
  index,
  labels,
  onStartLesson,
}: {
  unit: CurriculumUnit
  index: number
  labels: ReturnType<typeof useTranslation>['exercises']
  onStartLesson: (l: Lesson) => void
}) {
  const completedCount = unit.lessons.filter((l) => l.isCompleted).length
  const progress = unit.lessons.length > 0 ? (completedCount / unit.lessons.length) * 100 : 0
  const isEven = index % 2 === 0

  return (
    <section
      className={cn(
        'relative flex flex-col items-start md:flex-row md:items-center',
        isEven && 'md:flex-row-reverse',
      )}
    >
      <div className="bg-primary text-primary-foreground z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-md md:absolute md:left-1/2 md:-ml-5">
        {unit.isCompleted ? (
          <CheckCircle className="h-5 w-5" aria-hidden="true" />
        ) : (
          <span className="font-mono text-sm font-bold tabular-nums">{index + 1}</span>
        )}
      </div>

      <div
        className={cn(
          'mt-3 w-full pl-14 md:mt-0 md:w-[46%] md:pl-0',
          isEven ? 'md:pl-10' : 'md:pr-10',
        )}
      >
        <div className="border-border bg-card space-y-4 rounded-xl border p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="outline" className="border-amber-500/30 text-amber-400">
              {labels.level} {unit.level}
            </Badge>
            <span className="text-muted-foreground text-xs font-medium tabular-nums">
              {completedCount}/{unit.lessons.length} {labels.lessons}
            </span>
          </div>

          <div className="space-y-1">
            <h4 className="text-foreground text-lg font-bold text-balance">{unit.title}</h4>
            <p className="text-muted-foreground text-sm leading-relaxed">{unit.description}</p>
          </div>

          <div className="space-y-1.5">
            <div className="text-muted-foreground flex justify-between text-xs font-semibold tracking-wider uppercase tabular-nums">
              <span>{labels.mastery}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress
              value={progress}
              aria-label={`${unit.title}: ${Math.round(progress)}%`}
              className="h-2"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 pt-1">
            {unit.lessons.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                disabled={!lesson.isUnlocked}
                onClick={() => onStartLesson(lesson)}
                aria-label={
                  lesson.isUnlocked
                    ? `${lesson.title} — ${labels.openInPractice}`
                    : `${lesson.title} — ${labels.locked}`
                }
                className={cn(
                  'focus-visible:ring-ring flex w-full items-center justify-between rounded-lg border p-3 text-left transition-[background-color,border-color] focus-visible:ring-2 focus-visible:outline-none',
                  lesson.isUnlocked
                    ? 'hover:bg-accent border-border bg-background cursor-pointer'
                    : 'border-border/60 bg-muted/20 cursor-not-allowed border-dashed opacity-60',
                  lesson.isCompleted && 'border-green-500/30 bg-green-500/10',
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                      lesson.isCompleted
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {lesson.isCompleted ? (
                      <CheckCircle className="h-4 w-4" aria-hidden="true" />
                    ) : lesson.isUnlocked ? (
                      <Target className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Lock className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-foreground truncate text-sm font-bold">{lesson.title}</div>
                    <div className="text-muted-foreground line-clamp-1 text-xs">
                      {lesson.description}
                    </div>
                  </div>
                </div>
                {lesson.isUnlocked && (
                  <ChevronRight
                    className="text-muted-foreground ml-2 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            ))}
          </div>

          {unit.learningObjectives.length > 0 && (
            <div className="border-border border-t pt-3">
              <p className="text-muted-foreground mb-2 text-[11px] font-bold tracking-widest uppercase">
                {labels.learningObjectives}
              </p>
              <ul className="grid grid-cols-1 gap-1">
                {unit.learningObjectives.map((obj) => (
                  <li
                    key={obj.id}
                    className="text-muted-foreground flex items-center gap-2 text-xs"
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400"
                      aria-hidden="true"
                    />
                    {obj.label}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
