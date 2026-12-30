import { describe, it, expect, vi, beforeEach } from 'vitest'
import { usePracticeStore, createSafeSet } from '@/stores/practice-store'
import type { PracticeEvent } from '@/lib/practice-core'
import type { Exercise } from '@/lib/domain/exercise'

function createFixtureExercise(noteCount: number): Exercise {
  return {
    id: 'test',
    name: 'Test',
    description: 'Fixture exercise',
    difficulty: 'Beginner',
    category: 'Open Strings',
    scoreMetadata: {
      clef: 'G',
      timeSignature: { beats: 4, beatType: 4 },
      keySignature: 0,
    },
    notes: Array.from({ length: noteCount }, () => ({
      pitch: { step: 'A', octave: 4, alter: 0 },
      duration: 4 as const,
    })),
    technicalGoals: [],
    estimatedDuration: '1 min',
    technicalTechnique: 'Intonation',
    musicXML: '',
  }
}

describe('TASK-15 · sessionToken anti-stale', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usePracticeStore.setState({
      practiceState: {
        status: 'listening',
        exercise: createFixtureExercise(1),
        currentIndex: 0,
        detectionHistory: [],
        perfectNoteStreak: 0,
        holdDuration: 0,
      },
      sessionToken: 'initial-token',
    })
  })

  it('should discard updates from the safeSet mechanism if the token is stale', () => {
    const staleToken = 'old-token'
    const currentToken = 'new-token'

    usePracticeStore.setState({ sessionToken: currentToken })

    const safeSetStale = createSafeSet({
      set: (partial) => usePracticeStore.setState(partial),
      get: () => usePracticeStore.getState(),
      currentToken: staleToken,
    })

    const initialState = usePracticeStore.getState().practiceState
    if (!initialState) throw new Error('Expected initial practiceState')

    safeSetStale({
      practiceState: { ...initialState, currentIndex: 99 },
    })

    expect(usePracticeStore.getState().practiceState?.currentIndex).toBe(0)

    const safeSetCurrent = createSafeSet({
      set: (partial) => usePracticeStore.setState(partial),
      get: () => usePracticeStore.getState(),
      currentToken: currentToken,
    })

    safeSetCurrent({
      practiceState: { ...initialState, currentIndex: 5 },
    })

    expect(usePracticeStore.getState().practiceState?.currentIndex).toBe(5)
  })

  it('internalUpdate should use session token if provided (simulated)', () => {
    const token = 'active-token'
    usePracticeStore.setState({
      sessionToken: token,
      practiceState: {
        status: 'listening',
        exercise: createFixtureExercise(3),
        currentIndex: 0,
        detectionHistory: [],
        perfectNoteStreak: 0,
        holdDuration: 0,
      },
    })

    const safeUpdate = (event: PracticeEvent) => {
      const { sessionToken } = usePracticeStore.getState()
      if (sessionToken === token) {
        usePracticeStore.getState().internalUpdate(event)
      }
    }

    safeUpdate({ type: 'JUMP_TO_NOTE', payload: { index: 1 } })
    expect(usePracticeStore.getState().practiceState?.currentIndex).toBe(1)

    usePracticeStore.setState({ sessionToken: 'different-token' })
    safeUpdate({ type: 'JUMP_TO_NOTE', payload: { index: 2 } })
    expect(usePracticeStore.getState().practiceState?.currentIndex).toBe(1)
  })
})
