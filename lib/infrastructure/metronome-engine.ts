import { audioManager } from './audio-manager'

export interface MetronomeEvent {
  beat: number
  time: number
}

/**
 * Unified high-precision metronome engine using the Web Audio API lookahead scheduler.
 */
export class MetronomeEngine {
  private nextTickTime: number = 0
  private bpm: number = 60
  private isRunning: boolean = false
  private timerId: ReturnType<typeof setTimeout> | null = null
  private visualTimers: Set<ReturnType<typeof setTimeout>> = new Set()
  private beatCounter: number = 0
  private readonly lookaheadMs: number = 25.0
  private readonly scheduleAheadSec: number = 0.1
  private onTick?: (event: MetronomeEvent) => void

  constructor(onTick?: (event: MetronomeEvent) => void) {
    this.onTick = onTick
  }

  setOnTick(onTick?: (event: MetronomeEvent) => void): void {
    this.onTick = onTick
  }

  start(bpm?: number): void {
    if (this.isRunning) return

    if (bpm !== undefined && bpm > 0) {
      this.bpm = bpm
    }

    const context = audioManager.getContext()
    if (!context) return

    this.isRunning = true
    this.beatCounter = 0
    this.nextTickTime = context.currentTime
    this.scheduler()
  }

  stop(): void {
    this.isRunning = false
    if (this.timerId !== null) {
      clearTimeout(this.timerId)
      this.timerId = null
    }
    for (const timer of this.visualTimers) {
      clearTimeout(timer)
    }
    this.visualTimers.clear()
  }

  setTempo(bpm: number): void {
    if (bpm > 0) {
      this.bpm = bpm
    }
  }

  getBpm(): number {
    return this.bpm
  }

  isActive(): boolean {
    return this.isRunning
  }

  private scheduler(): void {
    const context = audioManager.getContext()
    if (!context || !this.isRunning) return

    while (this.nextTickTime < context.currentTime + this.scheduleAheadSec) {
      this.scheduleTick(this.beatCounter, this.nextTickTime, context)
      this.advanceTick()
    }

    if (this.isRunning) {
      this.timerId = globalThis.setTimeout(() => this.scheduler(), this.lookaheadMs)
    }
  }

  private advanceTick(): void {
    const secondsPerBeat = 60.0 / this.bpm
    this.nextTickTime += secondsPerBeat
    this.beatCounter = (this.beatCounter + 1) % 4
  }

  private scheduleTick(beat: number, time: number, context: AudioContext): void {
    const delayMs = Math.max(0, (time - context.currentTime) * 1000)
    if (delayMs <= 1) {
      this.onTick?.({ beat, time })
    } else {
      const visualTimer = globalThis.setTimeout(() => {
        this.visualTimers.delete(visualTimer)
        if (this.isRunning) {
          this.onTick?.({ beat, time })
        }
      }, delayMs)
      this.visualTimers.add(visualTimer)
    }

    const osc = context.createOscillator()
    const envelope = context.createGain()

    osc.frequency.value = beat === 0 ? 1000 : 660
    envelope.gain.value = 1
    envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.05)

    osc.connect(envelope)
    envelope.connect(context.destination)

    osc.start(time)
    osc.stop(time + 0.06)
  }
}
