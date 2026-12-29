import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { usePracticeStore } from '@/stores/practice-store'
import { useAnalyticsStore } from '@/stores/analytics-store'
import { usePracticeShortcuts } from '@/hooks/use-practice-shortcuts'
import { audioManager } from '@/lib/infrastructure/audio-manager'
import type { Exercise } from '@/lib/exercises/types'

vi.mock('@/lib/infrastructure/audio-manager', () => ({
  audioManager: {
    initialize: vi.fn().mockResolvedValue({
      context: { sampleRate: 44100 },
      analyser: { fftSize: 2048 },
      stream: {},
    }),
    cleanup: vi.fn().mockResolvedValue(undefined),
    getContext: vi.fn(() => ({ sampleRate: 44100 })),
    getAnalyser: vi.fn(() => undefined),
  },
}))

const mockExercise: Exercise = {
  id: 'hands-busy-test-ex',
  name: 'Hands Busy Test',
  description: 'Test exercise',
  category: 'Open Strings',
  difficulty: 'Beginner',
  scoreMetadata: {
    clef: 'G',
    timeSignature: { beats: 4, beatType: 4 },
    keySignature: 0,
  },
  notes: [
    { pitch: { step: 'A', octave: 4, alter: 0 }, duration: 4 },
    { pitch: { step: 'E', octave: 5, alter: 0 }, duration: 4 },
  ],
  musicXML: '',
  technicalGoals: [],
  estimatedDuration: '1m',
  technicalTechnique: 'None',
}

describe('Hands-busy UX improvements', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    usePracticeStore.getState().reset()
    useAnalyticsStore.setState({ currentSession: undefined, sessions: [] })
  })

  afterEach(() => {
    usePracticeStore.getState().reset()
    vi.useRealTimers()
  })

  it('runs a 3-2-1 countdown before activating the practice session', async () => {
    usePracticeStore.getState().loadExercise(mockExercise)

    await usePracticeStore.getState().startWithCountdown(3)
    expect(usePracticeStore.getState().countdown).toBe(3)
    expect(usePracticeStore.getState().status).toBe('ready')

    vi.advanceTimersByTime(1000)
    expect(usePracticeStore.getState().countdown).toBe(2)

    vi.advanceTimersByTime(1000)
    expect(usePracticeStore.getState().countdown).toBe(1)

    vi.advanceTimersByTime(1000)
    expect(usePracticeStore.getState().countdown).toBeNull()
    expect(usePracticeStore.getState().status).toBe('active')
    expect(usePracticeStore.getState().practiceState?.status).toBe('listening')
    expect(useAnalyticsStore.getState().currentSession?.exerciseId).toBe(mockExercise.id)
  })

  it('cancels countdown cleanly without starting session', async () => {
    usePracticeStore.getState().loadExercise(mockExercise)
    await usePracticeStore.getState().startWithCountdown(3)
    expect(usePracticeStore.getState().countdown).toBe(3)

    await usePracticeStore.getState().cancelCountdown()
    expect(usePracticeStore.getState().countdown).toBeNull()
    expect(usePracticeStore.getState().status).toBe('ready')
    expect(audioManager.cleanup).toHaveBeenCalled()
  })

  it('finalizes analytics session when all notes are completed', async () => {
    usePracticeStore.getState().loadExercise(mockExercise)
    await usePracticeStore.getState().start()

    usePracticeStore.getState().internalUpdate({
      type: 'NOTE_DETECTED',
      payload: { pitch: 'A4', pitchHz: 440, cents: 2, confidence: 0.95, timestamp: Date.now() },
    })
    usePracticeStore.getState().internalUpdate({
      type: 'NOTE_MATCHED',
      payload: { isPerfect: true, technique: {} as never },
    })

    usePracticeStore.getState().internalUpdate({
      type: 'NOTE_DETECTED',
      payload: { pitch: 'E5', pitchHz: 659.25, cents: 0, confidence: 0.95, timestamp: Date.now() },
    })
    usePracticeStore.getState().internalUpdate({
      type: 'NOTE_MATCHED',
      payload: { isPerfect: true, technique: {} as never },
    })

    expect(usePracticeStore.getState().practiceState?.status).toBe('completed')
    const sessions = useAnalyticsStore.getState().sessions
    expect(sessions.length).toBe(1)
    expect(sessions[0].exerciseId).toBe(mockExercise.id)
  })

  it('supports Space, R, C, Z, and Escape shortcuts while ignoring inputs and modifiers', () => {
    const dispatch = vi.fn()
    const onToggleZenMode = vi.fn()
    const onStartWithCountdown = vi.fn()
    const onCancelCountdown = vi.fn()

    renderHook(() =>
      usePracticeShortcuts({
        status: 'listening',
        dispatch,
        onToggleZenMode,
        hasExercise: true,
        currentNoteIndex: 2,
        isCountdownActive: false,
        isZenMode: false,
        onStartWithCountdown,
        onCancelCountdown,
      }),
    )

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r' }))
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'c' }))
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z' }))
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', ctrlKey: true }))
    })

    expect(dispatch).toHaveBeenCalledWith({ type: 'JUMP_TO_NOTE', payload: { index: 2 } })
    expect(dispatch).toHaveBeenCalledWith({ type: 'JUMP_TO_NOTE', payload: { index: 3 } })
    expect(dispatch).toHaveBeenCalledWith({ type: 'STOP_SESSION' })
    expect(onToggleZenMode).toHaveBeenCalledTimes(1)

    const input = document.createElement('input')
    document.body.appendChild(input)
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }))
    document.body.removeChild(input)

    expect(onToggleZenMode).toHaveBeenCalledTimes(1)
  })
})
