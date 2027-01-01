import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import {
  AppBottomNavigation,
  type AppDestination,
} from '../components/navigation/app-bottom-navigation'
import { usePreferencesStore } from '../stores/preferences-store'

describe('AppBottomNavigation', () => {
  beforeEach(() => {
    usePreferencesStore.getState().setLanguage('es')
  })

  it('shows the five main destinations and marks the active one with aria-current', () => {
    render(<AppBottomNavigation value="practice" onChange={vi.fn()} />)

    const nav = screen.getByRole('navigation', { name: /navegación principal/i })
    expect(nav).toBeTruthy()

    const practice = screen.getByRole('button', { name: 'Práctica' })
    const exercises = screen.getByRole('button', { name: 'Ejercicios' })
    const tuner = screen.getByRole('button', { name: 'Afinador' })
    const progress = screen.getByRole('button', { name: 'Progreso' })
    const settings = screen.getByRole('button', { name: 'Configuración' })

    expect(practice.getAttribute('aria-current')).toBe('page')
    expect(exercises.getAttribute('aria-current')).toBeNull()
    expect(tuner.getAttribute('aria-current')).toBeNull()
    expect(progress.getAttribute('aria-current')).toBeNull()
    expect(settings.getAttribute('aria-current')).toBeNull()
  })

  it('reports the selected destination', () => {
    const onChange = vi.fn()
    render(<AppBottomNavigation value="practice" onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Ejercicios' }))
    expect(onChange).toHaveBeenCalledWith<[AppDestination]>('exercises')

    fireEvent.click(screen.getByRole('button', { name: 'Afinador' }))
    expect(onChange).toHaveBeenCalledWith<[AppDestination]>('tuner')
  })

  it('keeps the active state on the matching destination', () => {
    render(<AppBottomNavigation value="settings" onChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Configuración' }).getAttribute('aria-current')).toBe(
      'page',
    )
  })

  it('marks Exercises as the active destination', () => {
    render(<AppBottomNavigation value="exercises" onChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Ejercicios' }).getAttribute('aria-current')).toBe(
      'page',
    )
    expect(screen.getByRole('button', { name: 'Práctica' }).getAttribute('aria-current')).toBeNull()
  })
})
