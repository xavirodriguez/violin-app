import { audioManager } from '../infrastructure/audio-manager'
import { PitchDetector, PitchDetectionResult } from '../pitch-detector'
import { MusicalNote, PracticeEvent, formatPitchName } from '../practice-core'
import { DetectedNote, PracticeState } from '../domain/practice'
import { TechniqueAnalysisAgent } from '../technique-analysis-agent'
import { calculateLiveObservations } from '../live-observations'
import type {
  Cents,
  Hz,
  MusicalNoteName,
  NoteSegment,
  PitchedFrame,
  TimestampMs,
} from '../technique-types'

/**
 * Minimal store access interface required by {@link PracticeService}.
 * Decouples the domain/application audio loop from Zustand UI stores.
 */
export interface PracticeStorePort {
  practiceState: PracticeState | undefined
  requiredHoldTime: number
  centsTolerance?: number
  detectionThreshold?: number
  onPitchUpdate?: (pitchHz: number, confidence: number) => void
  internalUpdate: (event: PracticeEvent) => void
}

const DEFAULT_CENTS_TOLERANCE = 20
const DEFAULT_RMS_THRESHOLD = 0.005
const MAX_NOTE_FRAMES = 240

/**
 * PracticeService
 *
 * Manages the real-time audio loop for the practice session and evaluates
 * intonation, hold duration, and violin technique metrics without coupling to UI stores.
 */
export class PracticeService {
  private rafId: number | null = null
  private detector: PitchDetector | null = null
  private readonly techniqueAgent = new TechniqueAnalysisAgent()
  private buffer: Float32Array = new Float32Array(2048)
  private holdStartTime: number | null = null
  private consecutiveMisses = 0
  private readonly MAX_MISSES = 5
  private lastUpdateTime = 0
  private readonly UPDATE_INTERVAL_MS = 100
  private cachedTargetPitch: string | null = null
  private cachedIndex: number = -1
  private cachedExerciseId: string = ''
  private noteFrames: PitchedFrame[] = []
  private noteDetections: DetectedNote[] = []
  private getStore: (() => PracticeStorePort) | null = null

  /**
   * Starts the audio processing loop.
   *
   * @param getStore - Accessor returning the current practice store state and callbacks.
   */
  start(getStore?: () => PracticeStorePort) {
    if (getStore) {
      this.getStore = getStore
    }
    this.stop()
    const context = audioManager.getContext()
    if (!context) {
      console.warn('[PracticeService] No audio context available')
      return
    }

    this.detector = new PitchDetector(context.sampleRate)
    this.loop()
  }

  /**
   * Stops the audio processing loop.
   */
  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.holdStartTime = null
    this.noteFrames = []
    this.noteDetections = []
  }

  private loop = () => {
    try {
      const analyser = audioManager.getAnalyser()
      if (!analyser || !this.detector) {
        this.rafId = requestAnimationFrame(this.loop)
        return
      }

      if (this.buffer.length !== analyser.fftSize) {
        this.buffer = new Float32Array(analyser.fftSize)
      }

      analyser.getFloatTimeDomainData(this.buffer as unknown as Float32Array<ArrayBuffer>)
      const store = this.getStore?.()
      const rmsThreshold = store?.detectionThreshold ?? DEFAULT_RMS_THRESHOLD
      const result = this.detector.detectPitchWithValidation(this.buffer, rmsThreshold)
      const rms = this.detector.calculateRMS(this.buffer)

      this.processDetectionResult(result, rms)
    } catch (err) {
      console.error('[PracticeService] Loop error:', err)
    }

    this.rafId = requestAnimationFrame(this.loop)
  }

  private processDetectionResult(result: PitchDetectionResult, rms: number) {
    const now = Date.now()
    const store = this.getStore?.()
    if (!store) return
    const shouldUpdateStore = now - this.lastUpdateTime > this.UPDATE_INTERVAL_MS

    if (result.pitchHz > 0 && result.confidence > 0.7) {
      store.onPitchUpdate?.(result.pitchHz, result.confidence)
      this.handlePitchDetected(result, rms, now, shouldUpdateStore)
    } else {
      store.onPitchUpdate?.(0, 0)
      if (shouldUpdateStore) {
        store.internalUpdate({ type: 'NO_NOTE_DETECTED' })
        this.lastUpdateTime = now
      }
      this.handleMiss()
    }
  }

  private handlePitchDetected(
    result: PitchDetectionResult,
    rms: number,
    now: number,
    shouldUpdateStore: boolean,
  ) {
    const store = this.getStore?.()
    if (!store) return
    const practiceState = store.practiceState
    const note = MusicalNote.fromFrequency(result.pitchHz)
    const detected: DetectedNote = {
      pitch: note.nameWithOctave,
      pitchHz: result.pitchHz,
      cents: note.centsDeviation,
      timestamp: now,
      confidence: result.confidence,
    }

    this.updateTargetCache(practiceState)

    const tolerance = store.centsTolerance ?? DEFAULT_CENTS_TOLERANCE
    const isCorrect =
      this.cachedTargetPitch === detected.pitch && Math.abs(detected.cents) <= tolerance

    this.recordNoteFrame(detected, rms)

    if (shouldUpdateStore) {
      store.internalUpdate({ type: 'NOTE_DETECTED', payload: detected })
      this.lastUpdateTime = now
    }

    if (isCorrect) {
      this.handleCorrectNote(detected, now, shouldUpdateStore)
    } else {
      this.handleMiss()
    }
  }

  private recordNoteFrame(detected: DetectedNote, rms: number) {
    const frame: PitchedFrame = {
      kind: 'pitched',
      timestamp: detected.timestamp as TimestampMs,
      pitchHz: detected.pitchHz as Hz,
      cents: detected.cents as Cents,
      rms,
      confidence: detected.confidence,
      noteName: detected.pitch as MusicalNoteName,
    }
    this.noteFrames.push(frame)
    if (this.noteFrames.length > MAX_NOTE_FRAMES) {
      this.noteFrames.shift()
    }
    this.noteDetections.unshift(detected)
    if (this.noteDetections.length > 20) {
      this.noteDetections.pop()
    }
  }

  private updateTargetCache(practiceState: PracticeState | undefined) {
    if (
      practiceState &&
      (this.cachedIndex !== practiceState.currentIndex ||
        this.cachedExerciseId !== practiceState.exercise.id)
    ) {
      this.cachedIndex = practiceState.currentIndex
      this.cachedExerciseId = practiceState.exercise.id
      const target = practiceState.exercise.notes[practiceState.currentIndex]
      this.cachedTargetPitch = target ? formatPitchName(target.pitch) : null
      this.noteFrames = []
      this.noteDetections = []
      this.holdStartTime = null
    }
  }

  private handleCorrectNote(detected: DetectedNote, now: number, shouldUpdateStore: boolean) {
    const store = this.getStore?.()
    if (!store) return
    this.consecutiveMisses = 0
    if (!this.holdStartTime) {
      this.holdStartTime = now
    }

    const holdDuration = now - this.holdStartTime

    if (shouldUpdateStore) {
      store.internalUpdate({
        type: 'HOLDING_NOTE',
        payload: { duration: holdDuration },
      })
    }

    if (holdDuration > store.requiredHoldTime) {
      const startTime = (this.noteFrames[0]?.timestamp ?? now - holdDuration) as TimestampMs
      const endTime = now as TimestampMs
      const targetPitch = (this.cachedTargetPitch ?? detected.pitch) as MusicalNoteName
      const segment: NoteSegment = {
        segmentId: `${this.cachedExerciseId}-${this.cachedIndex}-${now}`,
        noteIndex: Math.max(0, this.cachedIndex),
        targetPitch,
        startTime,
        endTime,
        durationMs: Math.max(1, endTime - startTime) as TimestampMs,
        frames: this.noteFrames,
      }
      const technique = this.techniqueAgent.analyzeSegment({ segment })
      const liveObs = calculateLiveObservations(this.noteDetections, targetPitch)
      const agentObs = this.techniqueAgent.generateObservations(technique)
      const observations = liveObs.length > 0 ? liveObs : agentObs

      store.internalUpdate({
        type: 'NOTE_MATCHED',
        payload: {
          isPerfect: Math.abs(detected.cents) < 10,
          technique,
          observations,
        },
      })
      this.holdStartTime = null
      this.noteFrames = []
      this.noteDetections = []
      this.lastUpdateTime = now
    }
  }

  private handleMiss() {
    this.consecutiveMisses++
    if (this.consecutiveMisses > this.MAX_MISSES) {
      this.holdStartTime = null
    }
  }
}

export const practiceService = new PracticeService()
