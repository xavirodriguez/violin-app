import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { ExercisesScreen } from '@/components/exercises/exercises-screen'
import { usePracticeStore } from '@/stores/practice-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useCurriculumStore } from '@/stores/curriculum-store'
import { useAnalyticsStore } from '@/stores/analytics-store'
import { INITIAL_CURRICULUM } from '@/lib/curriculum/content'
import { allExercises } from '@/lib/exercises'
import type { Exercise } from '@/lib/domain/exercise'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function findExerciseButton(exercise: Exercise) {
  return screen.getByRole('button', {
    name: (accessibleName) => accessibleName.includes(exercise.name),
  })
}

describe('ExercisesScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usePreferencesStore.getState().setLanguage('es')
    usePracticeStore.setState({
      practiceState: undefined,
      exercise: undefined,
      status: 'idle',
      paused: false,
      error: undefined,
    })
    useCurriculumStore.getState().initializeCurriculum(INITIAL_CURRICULUM)
    useAnalyticsStore.setState((state) => ({
      progress: { ...state.progress, exercisesCompleted: [], exerciseStats: {} },
    }))
  })

  it('lists every available exercise in the library', () => {
    render(<ExercisesScreen onOpenPractice={vi.fn()} />)

    const list = screen.getByRole('list', { name: 'Ejercicios disponibles' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(allExercises.length)
    expect(screen.getByText(`${allExercises.length} ejercicios disponibles`)).toBeTruthy()
    expect(findExerciseButton(allExercises[0])).toBeTruthy()
  })

  it('filters exercises by difficulty', () => {
    render(<ExercisesScreen onOpenPractice={vi.fn()} />)

    const intermediate = allExercises.filter((exercise) => exercise.difficulty === 'Intermediate')
    expect(intermediate.length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('radio', { name: 'Intermedio' }))

    const list = screen.getByRole('list', { name: 'Ejercicios disponibles' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(intermediate.length)
    expect(screen.getByText(`${intermediate.length} ejercicios disponibles`)).toBeTruthy()
    expect(
      screen.queryByRole('button', {
        name: (accessibleName) => accessibleName.includes(allExercises[0].name),
      }),
    ).toBeNull()

    const advanced = allExercises.filter((exercise) => exercise.difficulty === 'Advanced')
    fireEvent.click(screen.getByRole('radio', { name: 'Avanzado' }))
    if (advanced.length === 0) {
      expect(screen.getByText('No hay ejercicios para este filtro.')).toBeTruthy()
      expect(screen.queryByRole('list', { name: 'Ejercicios disponibles' })).toBeNull()
    } else {
      expect(
        within(screen.getByRole('list', { name: 'Ejercicios disponibles' })).getAllByRole(
          'listitem',
        ),
      ).toHaveLength(advanced.length)
    }

    fireEvent.click(screen.getByRole('radio', { name: 'Todos' }))
    expect(
      within(screen.getByRole('list', { name: 'Ejercicios disponibles' })).getAllByRole('listitem'),
    ).toHaveLength(allExercises.length)
  })

  it('shows the selected exercise, its completion state and its best result', () => {
    const selected = allExercises[0]
    const completed = allExercises[1]
    usePracticeStore.getState().loadExercise(selected)
    useAnalyticsStore.setState((state) => ({
      progress: {
        ...state.progress,
        exercisesCompleted: [completed.id],
        exerciseStats: {
          [completed.id]: {
            exerciseId: completed.id,
            timesCompleted: 2,
            bestAccuracy: 87,
            averageAccuracy: 80,
            fastestCompletionMs: 12000,
            lastPracticedMs: Date.now(),
          },
        },
      },
    }))

    render(<ExercisesScreen onOpenPractice={vi.fn()} />)

    const selectedButton = findExerciseButton(selected)
    expect(selectedButton.getAttribute('aria-current')).toBe('true')
    expect(within(selectedButton).getByText('Seleccionado')).toBeTruthy()

    const completedButton = findExerciseButton(completed)
    expect(completedButton.getAttribute('aria-current')).toBeNull()
    expect(within(completedButton).getByText('Completado')).toBeTruthy()
    expect(within(completedButton).getByText('Mejor')).toBeTruthy()
    expect(within(completedButton).getByText('87%')).toBeTruthy()
  })

  it('loads the chosen exercise without starting capture and opens Practice', () => {
    const onOpenPractice = vi.fn()
    const target = allExercises[1]
    render(<ExercisesScreen onOpenPractice={onOpenPractice} />)

    fireEvent.click(findExerciseButton(target))

    expect(usePracticeStore.getState().practiceState?.exercise.id).toBe(target.id)
    expect(usePracticeStore.getState().status).toBe('ready')
    expect(usePracticeStore.getState().paused).toBe(false)
    expect(onOpenPractice).toHaveBeenCalledTimes(1)
  })

  it('reuses the curriculum map in the itinerary tab and opens a lesson in Practice', () => {
    const onOpenPractice = vi.fn()
    render(<ExercisesScreen onOpenPractice={onOpenPractice} />)

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Itinerario' }), { button: 0 })

    expect(screen.getByRole('heading', { name: 'Tu Ruta de Aprendizaje' })).toBeTruthy()
    const firstUnit = INITIAL_CURRICULUM[0]
    expect(screen.getByRole('heading', { name: firstUnit.title })).toBeTruthy()

    const lesson = firstUnit.lessons.find((item) => item.isUnlocked)
    expect(lesson).toBeTruthy()
    if (!lesson) return

    fireEvent.click(screen.getByRole('button', { name: `${lesson.title} — Abrir en Práctica` }))

    expect(usePracticeStore.getState().practiceState?.exercise.id).toBe(lesson.exerciseId)
    expect(onOpenPractice).toHaveBeenCalledTimes(1)
  })
})
