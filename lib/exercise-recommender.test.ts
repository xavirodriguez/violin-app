import { describe, it, expect } from 'vitest'
import { getRecommendedExercise } from './exercise-recommender'
import type { Difficulty, Exercise, ExerciseCategory, ExerciseStats } from '@/lib/domain/exercise'
import type { AnalyticsStore } from '@/stores/analytics-store'

type UserProgress = AnalyticsStore['progress']

function makeExercise(
  id: string,
  name: string,
  difficulty: Difficulty,
  category: ExerciseCategory,
): Exercise {
  return {
    id,
    name,
    description: name,
    difficulty,
    category,
    scoreMetadata: {
      clef: 'G',
      timeSignature: { beats: 4, beatType: 4 },
      keySignature: 0,
    },
    notes: [],
    technicalGoals: [],
    estimatedDuration: '2 mins',
    technicalTechnique: 'Intonation',
    musicXML: '',
  }
}

function makeStats(
  exerciseId: string,
  overrides: Partial<ExerciseStats> & Pick<ExerciseStats, 'lastPracticedMs' | 'bestAccuracy'>,
): ExerciseStats {
  return {
    exerciseId,
    timesCompleted: 1,
    averageAccuracy: overrides.bestAccuracy,
    fastestCompletionMs: 1000,
    ...overrides,
  }
}

const mockExercises: Exercise[] = [
  makeExercise('1', 'Open G', 'Beginner', 'Open Strings'),
  makeExercise('2', 'Open D', 'Beginner', 'Open Strings'),
  makeExercise('3', 'D Major Scale', 'Intermediate', 'Scales'),
  makeExercise('4', 'G Major Scale', 'Intermediate', 'Scales'),
  makeExercise('5', 'Vivaldi Spring', 'Advanced', 'Songs'),
]

const emptyProgress: UserProgress = {
  userId: 'default',
  totalPracticeSessions: 0,
  totalPracticeTime: 0,
  exercisesCompleted: [],
  currentStreak: 0,
  longestStreak: 0,
  overallSkill: 0,
  intonationSkill: 0,
  rhythmSkill: 0,
  achievements: [],
  exerciseStats: {},
}

describe('getRecommendedExercise', () => {
  it('returns undefined if no exercises available', () => {
    expect(getRecommendedExercise({ exercises: [], userProgress: emptyProgress })).toBeUndefined()
  })

  it('suggests the first beginner exercise for a new user', () => {
    const rec = getRecommendedExercise({ exercises: mockExercises, userProgress: emptyProgress })
    expect(rec?.id).toBe('1')
  })

  it('Rule 1: suggests immediate re-attempt if last exercise failed (< 80% accuracy today)', () => {
    const progress: UserProgress = {
      ...emptyProgress,
      exerciseStats: {
        '1': makeStats('1', {
          lastPracticedMs: Date.now() - 1000,
          bestAccuracy: 75,
        }),
      },
    }
    const rec = getRecommendedExercise({
      exercises: mockExercises,
      userProgress: progress,
      lastPlayedId: '1',
    })
    expect(rec?.id).toBe('1')
  })

  it('Rule 2: suggests review/regression if historical accuracy is poor (< 70%)', () => {
    const exercisesWithRegression: Exercise[] = [
      ...mockExercises,
      makeExercise('0', 'Beginner Scale', 'Beginner', 'Scales'),
    ]
    const progress: UserProgress = {
      ...emptyProgress,
      exerciseStats: {
        '3': makeStats('3', {
          lastPracticedMs: Date.now() - 100000,
          bestAccuracy: 65,
        }),
      },
    }
    const rec = getRecommendedExercise({
      exercises: exercisesWithRegression,
      userProgress: progress,
    })
    expect(rec?.id).toBe('0')
  })

  it('Rule 3 & 4: suggests next unplayed exercise in target difficulty', () => {
    const progress: UserProgress = {
      ...emptyProgress,
      exerciseStats: {
        '1': makeStats('1', {
          lastPracticedMs: Date.now() - 2 * 86400000,
          bestAccuracy: 95,
        }),
      },
    }
    const rec = getRecommendedExercise({ exercises: mockExercises, userProgress: progress })
    expect(rec?.id).toBe('2')
  })

  it('Rule 3 & 4: progresses to Intermediate if all Beginner mastered', () => {
    const progress: UserProgress = {
      ...emptyProgress,
      exerciseStats: {
        '1': makeStats('1', {
          lastPracticedMs: Date.now() - 2 * 86400000,
          bestAccuracy: 95,
        }),
        '2': makeStats('2', {
          lastPracticedMs: Date.now() - 2 * 86400000,
          bestAccuracy: 95,
        }),
      },
    }
    const rec = getRecommendedExercise({ exercises: mockExercises, userProgress: progress })
    expect(rec?.id).toBe('3')
  })

  it('Rule 5: falls back to spaced repetition (oldest practiced)', () => {
    const progress: UserProgress = {
      ...emptyProgress,
      exerciseStats: {
        '1': makeStats('1', { lastPracticedMs: Date.now() - 1000, bestAccuracy: 95 }),
        '2': makeStats('2', { lastPracticedMs: Date.now() - 3 * 86400000, bestAccuracy: 95 }),
        '3': makeStats('3', { lastPracticedMs: Date.now() - 1000, bestAccuracy: 95 }),
        '4': makeStats('4', { lastPracticedMs: Date.now() - 1000, bestAccuracy: 95 }),
        '5': makeStats('5', { lastPracticedMs: Date.now() - 1000, bestAccuracy: 95 }),
      },
    }
    const rec = getRecommendedExercise({ exercises: mockExercises, userProgress: progress })
    expect(rec?.id).toBe('2')
  })
})
