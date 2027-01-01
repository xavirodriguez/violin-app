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

describe('Initialization Flow Verification (Practice Studio)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usePracticeStore.getState().reset()
    usePreferencesStore.getState().setLanguage('es')
  })

  it('auto-loads the first exercise and keeps score, fingerboard and start control visible together', async () => {
    render(<PracticeMode />)

    await waitFor(() => {
      const state = usePracticeStore.getState().practiceState
      expect(state).not.toBeUndefined()
      expect(state?.exercise.id).toBe(allExercises[0].id)
    })

    const startButton = await screen.findByRole('button', { name: /empezar/i })
    expect(startButton).toBeTruthy()

    // Exercise context lives in the score header instead of a global header
    expect(screen.getByText(new RegExp(allExercises[0].name, 'i'))).toBeTruthy()

    // Score and fingerboard are rendered at the same time
    expect(await screen.findByTestId('score-region')).toBeTruthy()
    expect(screen.getByRole('img', { name: /diapasón/i })).toBeTruthy()

    // Secondary tools moved behind the contextual options button
    expect(screen.getByRole('button', { name: /opciones de práctica/i })).toBeTruthy()
  })
})
