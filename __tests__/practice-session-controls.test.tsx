import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { PracticeControls } from '../components/practice/practice-controls'
import { usePreferencesStore } from '../stores/preferences-store'

const baseProps = {
  hasExercise: true,
  isPaused: false,
  onStart: vi.fn(),
  onPause: vi.fn(),
  onStop: vi.fn(),
  onOpenOptions: vi.fn(),
}

describe('PracticeControls', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usePreferencesStore.getState().setLanguage('es')
  })

  it('offers Start when the session is ready', () => {
    render(<PracticeControls {...baseProps} status="idle" />)

    const start = screen.getByRole('button', { name: /empezar/i })
    fireEvent.click(start)
    expect(baseProps.onStart).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /terminar/i })).toBeNull()
  })

  it('offers Pause and End while the session is listening', () => {
    render(<PracticeControls {...baseProps} status="listening" />)

    fireEvent.click(screen.getByRole('button', { name: /pausar/i }))
    expect(baseProps.onPause).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: /terminar/i }))
    expect(baseProps.onStop).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /empezar/i })).toBeNull()
  })

  it('offers Resume and End when a previous session is paused', () => {
    render(<PracticeControls {...baseProps} status="idle" isPaused />)

    fireEvent.click(screen.getByRole('button', { name: /reanudar/i }))
    expect(baseProps.onStart).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: /terminar/i })).toBeTruthy()
  })

  it('keeps the options button accessible and labelled', () => {
    render(<PracticeControls {...baseProps} status="idle" />)

    const options = screen.getByRole('button', { name: /opciones de práctica/i })
    fireEvent.click(options)
    expect(baseProps.onOpenOptions).toHaveBeenCalledTimes(1)
  })
})
