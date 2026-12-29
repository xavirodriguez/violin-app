import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import React from 'react'
import { ExercisePickerDialog } from '@/components/practice/exercise-picker-dialog'
import { SheetMusicAnnotations } from '@/components/sheet-music-annotations'
import { TunerDisplay } from '@/components/tuner/TunerDisplay'
import { useTunerStore } from '@/stores/tuner-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { allExercises } from '@/lib/exercises'

describe('Practice Studio components', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usePreferencesStore.getState().setLanguage('es')
  })

  it('ExercisePickerDialog selects an exercise in one click and closes', () => {
    const onSelect = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <ExercisePickerDialog
        open={true}
        onOpenChange={onOpenChange}
        selectedId={allExercises[0].id}
        onSelect={onSelect}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: new RegExp(allExercises[1].name, 'i') }))
    expect(onSelect).toHaveBeenCalledWith(allExercises[1])
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('SheetMusicAnnotations renders a live pitch badge over the active note', async () => {
    const containerRef = { current: document.createElement('div') }
    const scoreView = {
      isReady: true,
      sync: vi.fn(),
      reset: vi.fn(),
      getCursorPosition: vi.fn(() => ({ x: 120, y: 100 })),
    }

    render(
      <SheetMusicAnnotations
        annotations={{}}
        currentNoteIndex={0}
        scoreView={scoreView}
        containerRef={containerRef}
        livePitchStatus="flat"
        centsOff={-18}
      />,
    )

    await waitFor(() => {
      expect(screen.getByTestId('live-pitch-note-badge')).toBeTruthy()
    })
  })

  it('TunerDisplay clamps needle position within the gauge when deviation exceeds 50 cents', () => {
    useTunerStore.setState({
      state: {
        kind: 'DETECTED',
        note: 'A4',
        frequency: 410,
        cents: -120,
        confidence: 0.95,
      } as never,
    })

    render(<TunerDisplay />)
    const needle = screen.getByTestId('tuner-needle')
    const ratio = parseFloat(needle.getAttribute('data-cents-ratio') ?? 'NaN')
    expect(ratio).toBeGreaterThanOrEqual(-1)
    expect(ratio).toBeLessThanOrEqual(1)
    expect(needle.style.transform).toContain('translate3d(')
  })
})
