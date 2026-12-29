import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { PracticeMode } from '../components/practice-mode'
import { usePracticeStore } from '../stores/practice-store'
import { usePreferencesStore } from '../stores/preferences-store'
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
    applyHeatmap: vi.fn(),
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

describe('Initialization Flow Verification (Practice Studio)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usePracticeStore.getState().reset()
    usePreferencesStore.getState().setLanguage('es')
  })

  it('auto-loads the first exercise and shows the compact Practice Studio controls immediately', async () => {
    render(<PracticeMode />)

    await waitFor(() => {
      const state = usePracticeStore.getState().practiceState
      expect(state).not.toBeUndefined()
      expect(state?.exercise.id).toBe(allExercises[0].id)
    })

    const startButton = await screen.findByRole('button', { name: /empezar/i })
    expect(startButton).toBeTruthy()

    // Exercise picker button replaces the heavy inline ExerciseLibrary
    const pickerButton = screen.getByRole('button', { name: new RegExp(allExercises[0].name, 'i') })
    expect(pickerButton).toBeTruthy()
  })
})
