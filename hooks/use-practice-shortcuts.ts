'use client'

import { useEffect } from 'react'
import { PracticeUIEvent, PracticeStatus } from '@/lib/domain/practice'

interface UsePracticeShortcutsParams {
  status: PracticeStatus
  dispatch: (event: PracticeUIEvent) => void
  onToggleZenMode: () => void
  hasExercise?: boolean
  currentNoteIndex?: number
  isCountdownActive?: boolean
  isZenMode?: boolean
  onStartWithCountdown?: () => void
  onCancelCountdown?: () => void
  onRestartExercise?: () => void
}

function shouldIgnoreKeyEvent(e: KeyboardEvent): boolean {
  return e.metaKey || e.ctrlKey || e.altKey || isEditableElement(e.target)
}

function isEditableElement(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

function isPlayingStatus(status: PracticeStatus): boolean {
  return status === 'listening' || status === 'validating' || status === 'correct'
}

/**
 * Hook to manage keyboard shortcuts for the practice session.
 */
export function usePracticeShortcuts(params: UsePracticeShortcutsParams) {
  const {
    status,
    dispatch,
    onToggleZenMode,
    hasExercise = true,
    currentNoteIndex = 0,
    isCountdownActive = false,
    isZenMode = false,
    onStartWithCountdown,
    onCancelCountdown,
    onRestartExercise,
  } = params

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (shouldIgnoreKeyEvent(e)) return

      const key = e.key.toLowerCase()
      if (key === 'z') {
        e.preventDefault()
        onToggleZenMode()
        return
      }
      if (e.key === 'Escape') {
        handleEscapeShortcut({
          e,
          isCountdownActive,
          isZenMode,
          status,
          onCancelCountdown,
          onToggleZenMode,
          dispatch,
        })
        return
      }
      if (key === ' ') {
        handleSpaceShortcut({
          e,
          isCountdownActive,
          hasExercise,
          status,
          onCancelCountdown,
          onRestartExercise,
          onStartWithCountdown,
          dispatch,
        })
        return
      }
      handleNoteNavigationShortcut({ e, key, hasExercise, status, currentNoteIndex, dispatch })
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [
    status,
    dispatch,
    onToggleZenMode,
    hasExercise,
    currentNoteIndex,
    isCountdownActive,
    isZenMode,
    onStartWithCountdown,
    onCancelCountdown,
    onRestartExercise,
  ])
}

function handleNoteNavigationShortcut(params: {
  e: KeyboardEvent
  key: string
  hasExercise: boolean
  status: PracticeStatus
  currentNoteIndex: number
  dispatch: (event: PracticeUIEvent) => void
}) {
  const { e, key, hasExercise, status, currentNoteIndex, dispatch } = params
  if (!hasExercise || status === 'idle' || status === 'completed') return

  if (key === 'r') {
    e.preventDefault()
    dispatch({ type: 'JUMP_TO_NOTE', payload: { index: currentNoteIndex } })
  } else if (key === 'c') {
    e.preventDefault()
    dispatch({ type: 'JUMP_TO_NOTE', payload: { index: currentNoteIndex + 1 } })
  }
}

function handleEscapeShortcut(params: {
  e: KeyboardEvent
  isCountdownActive: boolean
  isZenMode: boolean
  status: PracticeStatus
  onCancelCountdown?: () => void
  onToggleZenMode: () => void
  dispatch: (event: PracticeUIEvent) => void
}) {
  const { e, isCountdownActive, isZenMode, status, onCancelCountdown, onToggleZenMode, dispatch } =
    params
  if (isCountdownActive) {
    e.preventDefault()
    onCancelCountdown?.()
  } else if (isZenMode) {
    e.preventDefault()
    onToggleZenMode()
  } else if (isPlayingStatus(status)) {
    e.preventDefault()
    dispatch({ type: 'STOP_SESSION' })
  }
}

function handleSpaceShortcut(params: {
  e: KeyboardEvent
  isCountdownActive: boolean
  hasExercise: boolean
  status: PracticeStatus
  onCancelCountdown?: () => void
  onRestartExercise?: () => void
  onStartWithCountdown?: () => void
  dispatch: (event: PracticeUIEvent) => void
}) {
  const {
    e,
    isCountdownActive,
    hasExercise,
    status,
    onCancelCountdown,
    onRestartExercise,
    onStartWithCountdown,
    dispatch,
  } = params

  if (isCountdownActive) {
    e.preventDefault()
    onCancelCountdown?.()
    return
  }

  if (isPlayingStatus(status)) {
    e.preventDefault()
    dispatch({ type: 'STOP_SESSION' })
    return
  }

  if (!hasExercise) return

  e.preventDefault()
  if (status === 'completed') {
    onRestartExercise?.()
  }
  if (onStartWithCountdown) {
    onStartWithCountdown()
  } else {
    dispatch({ type: 'START_SESSION' })
  }
}
