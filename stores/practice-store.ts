/**
 * PracticeStore
 *
 * Orchestrates the practice session lifecycle, audio device binding, and analytics recording.
 */

'use client'

import { create } from 'zustand'
import { allExercises } from '@/lib/exercises'
import {
  type PracticeState,
  type PracticeEvent,
  reducePracticeEvent,
  formatPitchName,
} from '@/lib/practice-core'
import { type PracticeUIEvent, type LoopRegion } from '@/lib/domain/practice'
import { toAppError, AppError } from '@/lib/errors/app-error'
import { audioManager } from '@/lib/infrastructure/audio-manager'
import { practiceService, type PracticeStorePort } from '@/lib/practice/practice-service'
import { validateExercise } from '@/lib/exercises/validation'
import type { Exercise } from '@/lib/domain/exercise'
import { audioPlayerService } from '@/lib/audio/audio-player'
import { FEEDBACK_CONFIGS, type FeedbackLevel } from '@/lib/user-preferences'
import { useAnalyticsStore } from './analytics-store'
import { usePreferencesStore } from './preferences-store'
import { useCalibrationStore } from './calibration-store'
import { useTunerStore } from './tuner-store'

let countdownTimer: ReturnType<typeof setInterval> | undefined
let countdownPending = false

function clearCountdownTimer() {
  countdownPending = false
  if (countdownTimer !== undefined) {
    clearInterval(countdownTimer)
    countdownTimer = undefined
  }
}

function buildServicePort(get: () => PracticeStore): PracticeStorePort {
  const store = get()
  const noiseFloor = useCalibrationStore.getState().noiseFloor
  const tunerThreshold = useTunerStore.getState().detectionThreshold
  return {
    practiceState: store.practiceState,
    requiredHoldTime: store.requiredHoldTime,
    centsTolerance: getEffectiveCentsTolerance(),
    detectionThreshold: Math.max(0.003, Math.min(tunerThreshold, noiseFloor * 1.2)),
    onPitchUpdate: (pitchHz, confidence) => {
      useTunerStore.getState().updatePitch(pitchHz, confidence)
    },
    internalUpdate: store.internalUpdate,
  }
}

function activateSession(
  analyser: AnalyserNode,
  get: () => PracticeStore,
  set: (partial: Partial<PracticeStore>) => void,
) {
  const sessionToken = Math.random().toString(36).substring(7)
  practiceService.start(() => buildServicePort(get))
  const currentState = get().practiceState
  const newState = currentState ? reducePracticeEvent(currentState, { type: 'START' }) : undefined
  set({
    status: 'active',
    analyser,
    sessionToken,
    practiceState: newState,
    countdown: null,
    error: undefined,
    paused: false,
  })
  if (currentState?.exercise) {
    useAnalyticsStore.getState().startSession({
      exerciseId: currentState.exercise.id,
      exerciseName: currentState.exercise.name,
      mode: 'practice',
    })
  }
}

export interface PracticeStore {
  status: 'idle' | 'ready' | 'active' | 'error'
  exercise: Exercise | undefined
  practiceState: PracticeState | undefined
  error: AppError | undefined
  analyser: AnalyserNode | undefined
  sessionToken: string | undefined

  countdown: number | null
  autoStartEnabled: boolean
  tempoConfig: { bpm: number; scale: number }
  loopRegion: LoopRegion | undefined
  requiredHoldTime: number
  /** True when an active session was paused (capture stopped) and awaits an explicit resume. */
  paused: boolean

  loadExercise: (exercise: Exercise) => void
  initialize: () => void
  start: () => Promise<void>
  startWithCountdown: (seconds?: number) => Promise<void>
  cancelCountdown: () => Promise<void>
  stop: (options?: { paused?: boolean }) => Promise<void>
  pause: () => Promise<void>
  reset: () => void
  internalUpdate: (event: PracticeEvent) => void
  dispatch: (event: PracticeUIEvent) => void
  setLoopRegion: (region: LoopRegion | undefined) => void
  setTempoConfig: (config: { bpm: number; scale: number }) => void
  setCountdown: (val: number | null) => void

  playNote: (frequencyOrUrl: number | string) => void
  playReference: () => Promise<void>
  toggleMetronome: () => void
}

/**
 * Creates a "safe" version of the Zustand `set` function that only applies
 * updates if the session token at the time of the update matches the current token.
 */
export function createSafeSet(params: {
  set: (partial: Partial<PracticeStore>) => void
  get: () => PracticeStore
  currentToken: string | undefined
}) {
  const { set, get, currentToken } = params

  return (partial: Partial<PracticeStore>) => {
    const storeToken = get().sessionToken
    if (currentToken !== storeToken) {
      return
    }
    set(partial)
  }
}

export const usePracticeStore = create<PracticeStore>((set, get) => ({
  status: 'idle',
  exercise: undefined,
  practiceState: undefined,
  error: undefined,
  analyser: undefined,
  sessionToken: undefined,

  countdown: null,
  autoStartEnabled: false,
  tempoConfig: { bpm: 60, scale: 1.0 },
  loopRegion: undefined,
  requiredHoldTime: 300,
  paused: false,

  loadExercise: (exercise) => {
    try {
      const validated = validateExercise(exercise)
      const indicatedBpm = validated.indicatedBpm ?? 60
      set({
        exercise: validated,
        paused: false,
        tempoConfig: { bpm: indicatedBpm, scale: 1.0 },
        practiceState: {
          status: 'idle',
          exercise: validated,
          currentIndex: 0,
          detectionHistory: [],
          perfectNoteStreak: 0,
          holdDuration: 0,
        },
        status: 'ready',
        error: undefined,
        analyser: undefined,
      })
    } catch (err) {
      set({
        status: 'error',
        error: toAppError(err),
        exercise: undefined,
        practiceState: undefined,
      })
    }
  },

  initialize: () => {
    if (!get().exercise && allExercises.length > 0) {
      get().loadExercise(allExercises[0])
    }
  },

  start: async () => {
    clearCountdownTimer()
    try {
      const deviceId = useTunerStore.getState().deviceId
      const resources = await audioManager.initialize(deviceId)
      activateSession(resources.analyser, get, set)
    } catch (err) {
      const appError = toAppError(err)
      set({ status: 'error', error: appError, countdown: null })
      console.error('[PracticeStore] Failed to start session:', appError)
    }
  },

  startWithCountdown: async (seconds = 3) => {
    const currentStatus = get().status
    if (currentStatus === 'active' || countdownPending || get().countdown !== null) {
      return
    }
    if (!get().practiceState) return

    if (seconds <= 0) {
      await get().start()
      return
    }

    clearCountdownTimer()
    countdownPending = true

    try {
      const deviceId = useTunerStore.getState().deviceId
      const resources = await audioManager.initialize(deviceId)
      if (!countdownPending) {
        await audioManager.cleanup()
        return
      }

      let remaining = seconds
      set({ countdown: remaining, error: undefined })

      countdownTimer = setInterval(() => {
        remaining -= 1
        if (remaining > 0) {
          set({ countdown: remaining })
          return
        }

        clearCountdownTimer()
        activateSession(resources.analyser, get, set)
      }, 1000)
    } catch (err) {
      clearCountdownTimer()
      const appError = toAppError(err)
      set({ status: 'error', error: appError, countdown: null })
      console.error('[PracticeStore] Failed to initialize audio for countdown:', appError)
    }
  },

  cancelCountdown: async () => {
    const wasCounting = countdownPending || get().countdown !== null
    clearCountdownTimer()
    if (!wasCounting) return
    set({ countdown: null })
    await audioManager.cleanup()
  },

  stop: async (options) => {
    clearCountdownTimer()
    practiceService.stop()
    const exerciseIdAtStop = get().exercise?.id
    await audioManager.cleanup()
    if (useAnalyticsStore.getState().currentSession) {
      useAnalyticsStore.setState({ currentSession: undefined })
    }
    const currentPracticeState = get().practiceState
    // A different exercise may have been loaded while audio cleanup was pending;
    // in that case the old paused flag must not carry over to the new selection.
    const isSameExercise = get().exercise?.id === exerciseIdAtStop
    set({
      status: 'ready',
      analyser: undefined,
      sessionToken: undefined,
      countdown: null,
      paused: options?.paused === true && isSameExercise,
      practiceState: currentPracticeState
        ? {
            ...currentPracticeState,
            status: 'idle',
            holdDuration: 0,
          }
        : undefined,
    })
  },

  pause: async () => {
    if (get().status !== 'active') return
    await get().stop({ paused: true })
  },

  reset: () => {
    clearCountdownTimer()
    void get().stop()
    set({
      status: 'idle',
      exercise: undefined,
      practiceState: undefined,
      error: undefined,
      analyser: undefined,
      sessionToken: undefined,
      countdown: null,
      paused: false,
    })
  },

  internalUpdate: (event) => {
    const { practiceState } = get()
    if (!practiceState) return

    recordAnalyticsForEvent(practiceState, event)
    const nextState = reducePracticeEvent(practiceState, event)

    set({ practiceState: nextState })

    if (practiceState.status !== 'completed' && nextState.status === 'completed') {
      handlePracticeCompleted(set)
    }
  },

  dispatch: (event) => {
    switch (event.type) {
      case 'START_SESSION':
        void get().startWithCountdown(3)
        break
      case 'STOP_SESSION':
        void get().stop()
        break
      case 'LOAD_EXERCISE':
        clearCountdownTimer()
        set({ countdown: null })
        get().loadExercise(event.payload.exercise)
        break
      case 'JUMP_TO_NOTE':
        get().internalUpdate({ type: 'JUMP_TO_NOTE', payload: { index: event.payload.index } })
        break
    }
  },

  setLoopRegion: (region) => set({ loopRegion: region }),
  setTempoConfig: (config) => set({ tempoConfig: config }),
  setCountdown: (val: number | null) => set({ countdown: val }),

  playNote: (frequencyOrUrl) => {
    const freq = typeof frequencyOrUrl === 'number' ? frequencyOrUrl : 440
    void audioPlayerService.playNote(freq)
  },
  playReference: async () => {
    const { exercise, tempoConfig } = get()
    if (!exercise) return

    try {
      await audioPlayerService.playExerciseSequence(exercise, { bpm: tempoConfig.bpm })
    } catch (err) {
      console.error('[PracticeStore] Failed to play reference:', err)
    }
  },
  toggleMetronome: () => {},
}))

export const useDerivedPracticeState = () => {
  const practiceState = usePracticeStore((s) => s.practiceState)
  if (!practiceState) {
    return {
      status: 'idle',
      progress: 0,
      currentNoteIndex: 0,
      totalNotes: 0,
      targetNote: undefined,
      targetPitchName: undefined,
      lastDetectedNote: undefined,
    }
  }

  const totalNotes = practiceState.exercise.notes.length
  const currentNote = practiceState.exercise.notes[practiceState.currentIndex]

  return {
    status: practiceState.status,
    progress: totalNotes > 0 ? (practiceState.currentIndex / totalNotes) * 100 : 0,
    currentNoteIndex: practiceState.currentIndex,
    totalNotes,
    targetNote: currentNote,
    targetPitchName: currentNote ? formatPitchName(currentNote.pitch) : undefined,
    lastDetectedNote: practiceState.detectionHistory[0],
  }
}

/**
 * Calculates the allowed cents deviation based on the user's persisted intonation skill.
 *
 * @remarks
 * Uses a linear mapping from skill (0-100) to tolerance (35-10 cents),
 * enforcing a floor of 15 cents.
 */
export function calculateCentsTolerance(skillOverride?: number): number {
  const skill = skillOverride ?? useAnalyticsStore.getState().progress?.intonationSkill ?? 0

  const baseTolerance = 35
  const maxBonus = 25
  const floor = 15

  const calculated = Math.round(baseTolerance - (skill / 100) * maxBonus)
  return Math.max(floor, calculated)
}

/**
 * Combines skill-derived cents tolerance with the user's chosen pedagogical feedback level.
 */
export function getEffectiveCentsTolerance(
  feedbackLevel?: FeedbackLevel,
  skillOverride?: number,
): number {
  const level = feedbackLevel ?? usePreferencesStore.getState().feedbackLevel ?? 'beginner'
  const levelTolerance = FEEDBACK_CONFIGS[level].centsTolerance
  const skillTolerance = calculateCentsTolerance(skillOverride)

  if (level === 'advanced') {
    return Math.min(skillTolerance, levelTolerance)
  }
  if (level === 'intermediate') {
    return Math.min(skillTolerance, levelTolerance)
  }
  return Math.min(skillTolerance, Math.max(levelTolerance, 20))
}

function recordAnalyticsForEvent(practiceState: PracticeState, event: PracticeEvent): void {
  const analyticsState = useAnalyticsStore.getState()
  if (!analyticsState.currentSession) return

  if (
    event.type === 'NOTE_DETECTED' &&
    (practiceState.status === 'listening' || practiceState.status === 'validating')
  ) {
    const target = practiceState.exercise.notes[practiceState.currentIndex]
    if (!target) return
    const targetPitch = formatPitchName(target.pitch)
    const tolerance = getEffectiveCentsTolerance()
    const wasInTune =
      event.payload.pitch === targetPitch && Math.abs(event.payload.cents) <= tolerance
    analyticsState.recordNoteAttempt({
      noteIndex: practiceState.currentIndex,
      targetPitch,
      cents: event.payload.cents,
      wasInTune,
    })
  } else if (event.type === 'NOTE_MATCHED') {
    analyticsState.recordNoteCompletion({
      noteIndex: practiceState.currentIndex,
      timeToCompleteMs: practiceState.holdDuration,
      technique: event.payload?.technique,
    })
  }
}

function handlePracticeCompleted(set: (partial: Partial<PracticeStore>) => void): void {
  clearCountdownTimer()
  practiceService.stop()
  void audioManager.cleanup().catch(() => {})
  if (useAnalyticsStore.getState().currentSession) {
    useAnalyticsStore.getState().endSession()
  }
  set({
    status: 'ready',
    analyser: undefined,
    sessionToken: undefined,
    countdown: null,
    paused: false,
  })
}
