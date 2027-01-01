import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { PracticeMode } from '../components/practice-mode'
import { usePracticeStore } from '../stores/practice-store'
import { usePreferencesStore } from '../stores/preferences-store'
import { audioManager } from '../lib/infrastructure/audio-manager'
import { allExercises } from '../lib/exercises'
import React from 'react'
import type {
  AnimatePresenceProps,
  MotionCircleProps,
  MotionDivProps,
} from '@/lib/testing/mock-types'

vi.mock('@/hooks/use-osmd-safe', () => ({
  useOSMDSafe: vi.fn(() => ({
    isReady: true,
    error: undefined,
    containerRef: { current: null },
    resetCursor: vi.fn(),
    advanceCursor: vi.fn(),
    highlightCurrentNote: vi.fn(),
    highlightRange: vi.fn(),
    applyHeatmap: vi.fn(),
    setZoom: vi.fn(),
    onNoteClick: vi.fn(),
    osmd: null,
    scoreView: {
      isReady: true,
      sync: vi.fn(),
      reset: vi.fn(),
      getCursorPosition: vi.fn(),
    },
  })),
}))

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: MotionDivProps) => <div {...props}>{children}</div>,
    circle: (props: MotionCircleProps) => <circle {...props} />,
  },
  AnimatePresence: ({ children }: AnimatePresenceProps) => <>{children}</>,
}))

function seedSession(currentIndex: number, status: 'listening' | 'idle') {
  const exercise = allExercises[0]
  usePracticeStore.setState({
    exercise,
    status: status === 'listening' ? 'active' : 'ready',
    paused: status === 'idle',
    error: undefined,
    practiceState: {
      status,
      exercise,
      currentIndex,
      detectionHistory: [],
      perfectNoteStreak: 0,
      holdDuration: 0,
    },
  })
}

describe('Practice session continuity across navigation', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    usePracticeStore.getState().reset()
    // Let the asynchronous stop() triggered by reset() settle before seeding state.
    await usePracticeStore.getState().stop()
    usePreferencesStore.getState().setLanguage('es')
  })

  it('stops capture and pauses the session when leaving Practice, keeping note progress', async () => {
    const cleanupSpy = vi.spyOn(audioManager, 'cleanup').mockResolvedValue(undefined)
    seedSession(2, 'listening')

    const { unmount } = render(<PracticeMode />)
    await screen.findByTestId('score-region')

    unmount()

    await waitFor(() => {
      expect(usePracticeStore.getState().status).toBe('ready')
      expect(cleanupSpy).toHaveBeenCalled()
    })
    expect(usePracticeStore.getState().practiceState?.currentIndex).toBe(2)
    expect(usePracticeStore.getState().practiceState?.status).toBe('idle')
  })

  it('does not restart capture automatically when returning to a paused session', async () => {
    const initializeSpy = vi.spyOn(audioManager, 'initialize')
    seedSession(3, 'idle')

    render(<PracticeMode />)

    expect(await screen.findByRole('button', { name: /reanudar/i })).toBeTruthy()
    expect(screen.getByText('4 / ' + allExercises[0].notes.length)).toBeTruthy()
    expect(initializeSpy).not.toHaveBeenCalled()
    expect(usePracticeStore.getState().status).toBe('ready')
  })
})
