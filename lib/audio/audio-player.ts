import { WebAudioPlayerAdapter } from '../adapters/web-audio-player.adapter'
import { audioManager } from '../infrastructure/audio-manager'
import { SequencePlayer, type PlaybackMode } from '../sequence-player'
import type { Exercise } from '../domain/exercise'

/**
 * Centralized audio player service for single tones and full exercise reference playback.
 */
class AudioPlayerService {
  private adapter: WebAudioPlayerAdapter | null = null
  private sequencePlayer: SequencePlayer | null = null

  private async getAdapter(): Promise<WebAudioPlayerAdapter> {
    const existingContext = audioManager.getContext()
    if (!this.adapter || !existingContext || existingContext.state === 'closed') {
      try {
        const resources = audioManager.isActive()
          ? { context: existingContext! }
          : await audioManager.initialize()
        await audioManager.resume()
        this.adapter = new WebAudioPlayerAdapter(resources.context)
        this.sequencePlayer = new SequencePlayer(this.adapter)
      } catch (err) {
        console.error('[AudioPlayerService] Failed to initialize adapter:', err)
        throw err
      }
    } else {
      await audioManager.resume()
    }
    return this.adapter
  }

  async playNote(frequency: number, durationMs: number = 1000): Promise<void> {
    const adapter = await this.getAdapter()
    await adapter.playNote(frequency, durationMs)
  }

  async playExerciseSequence(
    exercise: Exercise,
    options: {
      bpm?: number
      mode?: PlaybackMode
      onNoteStart?: (noteIndex: number) => void
    } = {},
  ): Promise<void> {
    const adapter = await this.getAdapter()
    if (!this.sequencePlayer) {
      this.sequencePlayer = new SequencePlayer(adapter)
    }
    await this.sequencePlayer.play(exercise, options.onNoteStart, {
      bpm: options.bpm ?? exercise.indicatedBpm ?? 60,
      mode: options.mode ?? 'clean',
    })
  }

  stopAll(): void {
    this.sequencePlayer?.stop()
    this.adapter?.stopAll()
  }
}

export const audioPlayerService = new AudioPlayerService()
