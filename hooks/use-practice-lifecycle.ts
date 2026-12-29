/**
 * usePracticeLifecycle
 *
 * Orchestrates the lifecycle of a practice session.
 */

'use client'

import { ScoreViewPort } from '@/lib/ports/score-view.port'
import { useEffect, useRef } from 'react'
import { usePracticeShortcuts } from './use-practice-shortcuts'
import { PracticeUIEvent, PracticeStatus } from '@/lib/domain/practice'
import { usePreferencesStore } from '@/stores/preferences-store'

interface LifecycleParams {
  dispatch: (event: PracticeUIEvent) => void
  onToggleZenMode: () => void
  scoreView: ScoreViewPort
  status: PracticeStatus
  currentNoteIndex: number
  hasExercise?: boolean
  isCountdownActive?: boolean
  isZenMode?: boolean
  onStartWithCountdown?: () => void
  onCancelCountdown?: () => void
  onRestartExercise?: () => void
}

export function usePracticeLifecycle(params: LifecycleParams) {
  const {
    dispatch,
    onToggleZenMode,
    scoreView,
    status,
    currentNoteIndex,
    hasExercise,
    isCountdownActive,
    isZenMode,
    onStartWithCountdown,
    onCancelCountdown,
    onRestartExercise,
  } = params
  const { enableHaptics, soundFeedbackEnabled } = usePreferencesStore()
  const lastIndexRef = useRef(currentNoteIndex)
  const audioCtxRef = useRef<AudioContext | null>(null)

  // Manage keyboard shortcuts
  usePracticeShortcuts({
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
  })

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [])

  // Synchronize visual score
  useEffect(() => {
    if (scoreView.isReady) {
      scoreView.sync(currentNoteIndex)
    }

    // Feedback for note completion
    const indexChanged = currentNoteIndex !== lastIndexRef.current
    const isAdvancement = currentNoteIndex > 0 && indexChanged

    if (isAdvancement) {
      if (enableHaptics && typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(50)
      }

      if (soundFeedbackEnabled) {
        playCompletionChime(audioCtxRef)
      }
    }

    lastIndexRef.current = currentNoteIndex
  }, [currentNoteIndex, scoreView, enableHaptics, soundFeedbackEnabled])
}

function playCompletionChime(audioCtxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.setValueAtTime(880, ctx.currentTime) // A5
    gain.gain.setValueAtTime(0.1, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.1)
  } catch (_e) {
    // Ignore audio errors during feedback
  }
}
