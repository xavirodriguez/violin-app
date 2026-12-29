/**
 * PracticeMode
 *
 * The main container component for the interactive practice session.
 * Refactored for MVP.
 */

'use client'

import { usePracticeStore, useDerivedPracticeState } from '@/stores/practice-store'
import { useAnalyticsStore } from '@/stores/analytics-store'
import { KeyboardShortcutsDialog } from '@/components/keyboard-shortcuts-dialog'
import { Button } from '@/components/ui/button'
import { useOSMDSafe } from '@/hooks/use-osmd-safe'
import { ExercisePreviewModal } from '@/components/exercise-preview-modal'
import { AudioTroubleshooter } from './practice/AudioTroubleshooter'
import { PracticeControls } from './practice/practice-controls'
import { PracticeMainContent } from './practice/practice-main-content'
import { usePracticeLifecycle } from '@/hooks/use-practice-lifecycle'
import { useAudioPlayer } from '@/hooks/use-audio-player'
import { useMetronome } from '@/hooks/use-metronome'
import { NoteAudioService } from '@/lib/note-audio.service'
import { audioPlayerService } from '@/lib/audio/audio-player'
import { NoteTimestamp } from '@/lib/domain/audio'
import { toast } from 'sonner'
import confetti from 'canvas-confetti'
import { useState, useEffect } from 'react'
import { Exercise } from '@/lib/domain/exercise'
import { PracticeStatus } from '@/lib/domain/practice'

/**
 * Custom hook to manage the local UI state for the practice view.
 */
export function usePracticeViewState() {
  const [preview, setPreview] = useState<Exercise | undefined>(undefined)
  const [view, setView] = useState<'focused' | 'full'>('focused')
  const [isZen, setIsZen] = useState(false)

  const state = { preview, view, isZen }
  const actions = { setPreview, setView, setIsZen }

  return { state, actions }
}

export function PracticeMode() {
  const practiceState = usePracticeStore((s) => s.practiceState)
  const lastDrillResult = usePracticeStore((s) => s.lastDrillResult)
  const sessions = useAnalyticsStore((s) => s.sessions)

  const countdown = usePracticeStore((s) => s.countdown)
  const startWithCountdown = usePracticeStore((s) => s.startWithCountdown)
  const cancelCountdown = usePracticeStore((s) => s.cancelCountdown)

  const [isReferencePlaying, setIsReferencePlaying] = useState(false)
  const [isMetronomeActive, setIsMetronomeActive] = useState(false)
  const bpm = usePracticeStore((s) => s.tempoConfig.bpm)
  const setTempoConfig = usePracticeStore((s) => s.setTempoConfig)

  const initialize = usePracticeStore.getState().initialize
  const dispatch = usePracticeStore.getState().dispatch

  useEffect(() => {
    initialize()
  }, [initialize])

  const { state: viewState, actions: viewActions } = usePracticeViewState()

  const xml = practiceState?.exercise.musicXML ?? ''
  const osmd = useOSMDSafe(xml)
  const setLoopRegion = usePracticeStore((s) => s.setLoopRegion)
  const loopRegion = usePracticeStore((s) => s.loopRegion)

  const player = useAudioPlayer()
  const [visualBeat, setVisualBeat] = useState(false)
  const metronome = useMetronome(() => {
    setVisualBeat(true)
    setTimeout(() => setVisualBeat(false), 100)
  })
  const derived = useDerivedPracticeState()

  const perfectNoteStreak = practiceState?.perfectNoteStreak ?? 0
  useEffect(() => {
    if (perfectNoteStreak > 0 && perfectNoteStreak % 5 === 0) {
      toast.success('Amazing consistency!', {
        description: `You've played ${perfectNoteStreak} notes with perfect intonation!`,
        icon: '🎻',
      })
    }
  }, [perfectNoteStreak])

  useEffect(() => {
    if ((lastDrillResult as { success?: boolean })?.success) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#c8820a', '#e8a020', '#6a8f62']
      })
    }
  }, [lastDrillResult])

  useEffect(() => {
    if (osmd.isReady) {
      return osmd.onNoteClick(({ noteIndex, event }) => {
        const isShiftPressed = event.shiftKey

        if (isShiftPressed && loopRegion?.isEnabled) {
          const start = Math.min(loopRegion.startNoteIndex, noteIndex)
          const end = Math.max(loopRegion.startNoteIndex, noteIndex)
          setLoopRegion({ ...loopRegion, startNoteIndex: start, endNoteIndex: end })
        } else {
          const clickedNote = practiceState?.exercise.notes[noteIndex]
          if (clickedNote) {
            const freq = NoteAudioService.getFrequencyFromTargetNote(clickedNote)
            player.playNote(freq, 1500)
            toast.info(`Listening to ${clickedNote.pitch}`, {
              icon: '♪',
              duration: 1500,
            })
          }

          setLoopRegion({
            startNoteIndex: noteIndex,
            endNoteIndex: noteIndex,
            isEnabled: true,
            tempoMultiplier: 1.0,
            history: [],
          })
        }
      })
    }
  }, [osmd.isReady, practiceState?.exercise, player, loopRegion, setLoopRegion])

  useEffect(() => {
    if (osmd.isReady && loopRegion?.isEnabled) {
      osmd.highlightRange(loopRegion.startNoteIndex, loopRegion.endNoteIndex)
    }
  }, [osmd.isReady, loopRegion])

  const handleStart = () => {
    void startWithCountdown(3)
  }

  const handleRestart = () => {
    if (practiceState) {
      dispatch({ type: 'LOAD_EXERCISE', payload: { exercise: practiceState.exercise } })
    }
  }

  const lifecycleParams = {
    dispatch,
    status: derived.status as PracticeStatus,
    currentNoteIndex: derived.currentNoteIndex,
    onToggleZenMode: () => viewActions.setIsZen((v) => !v),
    scoreView: osmd.scoreView,
    hasExercise: !!practiceState,
    isCountdownActive: countdown !== null,
    isZenMode: viewState.isZen,
    onStartWithCountdown: handleStart,
    onCancelCountdown: () => {
      void cancelCountdown()
    },
    onRestartExercise: handleRestart,
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      audioPlayerService.stopAll()
    }
  }, [])

  const centsTolerance = 20

  usePracticeLifecycle(lifecycleParams)

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-8">
      {countdown !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md">
          <div className="space-y-6 text-center text-white">
            <h2 className="text-2xl font-semibold tracking-widest text-amber-400 uppercase">
              Prepárate
            </h2>
            <div className="animate-ping-once text-9xl font-black tabular-nums">{countdown}</div>
            <p className="text-sm text-white/80">Coloca el violín y prepara el arco</p>
            <div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void cancelCountdown()}
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                Cancelar (Esc)
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6">
        <PracticeStatusHeader />
        <PracticeControlsRow
          isZen={viewState.isZen}
          onStart={handleStart}
          onPlayReference={async () => {
            if (isReferencePlaying) {
              audioPlayerService.stopAll()
              setIsReferencePlaying(false)
            } else if (practiceState?.exercise.referenceAudioUrl) {
              try {
                setIsReferencePlaying(true)
                const audioMap = practiceState.exercise.audioReferenceMap
                await audioPlayerService.playReference(practiceState.exercise.referenceAudioUrl as string, (timeMs) => {
                  if (audioMap) {
                    const note = audioMap.noteTimestamps.find(
                      (t: NoteTimestamp) => timeMs >= t.startMs && timeMs < t.endMs
                    )
                    if (note !== undefined) {
                      osmd.scoreView.sync(note.noteIndex)
                    }
                  }
                })
              } catch (err) {
                console.error('[PracticeMode] Reference playback failed:', err)
                toast.error('Could not play reference audio')
              } finally {
                setIsReferencePlaying(false)
              }
            }
          }}
          isReferencePlaying={isReferencePlaying}
          onToggleMetronome={async () => {
            try {
              await metronome.toggle(bpm)
              setIsMetronomeActive(metronome.isActive())
            } catch (err) {
              console.error('[PracticeMode] Metronome toggle failed:', err)
              toast.error('Could not start metronome')
            }
          }}
          isMetronomeActive={isMetronomeActive}
          visualBeat={visualBeat}
          bpm={bpm}
          onBpmChange={(newBpm) => {
            const indicatedBpm = practiceState?.exercise.indicatedBpm ?? 60
            setTempoConfig({ bpm: newBpm, scale: newBpm / indicatedBpm })
            metronome.setBpm(newBpm)
          }}
        />
        <PracticePreviewModal viewState={viewState} viewActions={viewActions} />
        <PracticeMainContent
          isZenModeEnabled={viewState.isZen}
          setPreviewExercise={viewActions.setPreview}
          centsTolerance={centsTolerance}
          sheetMusicView={viewState.view}
          setSheetMusicView={viewActions.setView}
          osmd={
            {
              isReady: osmd.isReady,
              error: osmd.error,
              containerRef: osmd.containerRef,
              scoreView: osmd.scoreView,
              applyHeatmap: osmd.applyHeatmap,
              onNoteClick: osmd.onNoteClick,
            } as unknown as never
          }
          sessions={sessions}
          onToggleZenMode={() => viewActions.setIsZen((v) => !v)}
        />
        <KeyboardShortcutsDialog />
      </div>
    </div>
  )
}

function PracticePreviewModal(params: {
  viewState: { preview: Exercise | undefined }
  viewActions: { setPreview: (ex: Exercise | undefined) => void }
}) {
  const { viewState, viewActions } = params
  const loadExercise = usePracticeStore((s) => s.loadExercise)
  const isOpen = !!viewState.preview

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      viewActions.setPreview(undefined)
    }
  }

  const handleStart = async () => {
    if (viewState.preview) {
      await loadExercise(viewState.preview)
      viewActions.setPreview(undefined)
    }
  }

  return (
    <ExercisePreviewModal
      exercise={viewState.preview}
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      onStart={handleStart}
    />
  )
}

function PracticeStatusHeader() {
  const status = usePracticeStore((s) => s.status)
  const error = usePracticeStore((s) => s.error)
  const start = usePracticeStore((s) => s.start)

  if (status === 'error') {
    const message = error?.message ?? 'Unknown error'
    return <AudioTroubleshooter error={message} onRetry={start} />
  }

  return <></>
}

function PracticeControlsRow({
  isZen,
  onStart,
  onPlayReference,
  isReferencePlaying,
  onToggleMetronome,
  isMetronomeActive,
  visualBeat,
  bpm,
  onBpmChange,
}: {
  isZen: boolean
  onStart: () => void
  onPlayReference?: () => void
  isReferencePlaying?: boolean
  onToggleMetronome?: () => void
  isMetronomeActive?: boolean
  visualBeat?: boolean
  bpm: number
  onBpmChange: (bpm: number) => void
}) {
  const statusStore = usePracticeStore((s) => s.status)
  const derived = useDerivedPracticeState()
  const dispatch = usePracticeStore.getState().dispatch
  const practiceState = usePracticeStore((s) => s.practiceState)

  const { status, progress, currentNoteIndex, totalNotes } = derived

  const shouldShow = !isZen && (statusStore !== 'idle' || !!practiceState)

  if (!shouldShow) return <></>

  const handleRestart = () =>
    practiceState &&
    dispatch({ type: 'LOAD_EXERCISE', payload: { exercise: practiceState.exercise } })

  return (
    <PracticeControls
      status={status as PracticeStatus}
      hasExercise={!!practiceState}
      onStart={onStart}
      onStop={() => dispatch({ type: 'STOP_SESSION' })}
      onRestart={handleRestart}
      onPlayReference={onPlayReference}
      isReferencePlaying={isReferencePlaying}
      onToggleMetronome={onToggleMetronome}
      isMetronomeActive={isMetronomeActive}
      visualBeat={visualBeat}
      bpm={bpm}
      onBpmChange={onBpmChange}
      progress={progress}
      currentNoteIndex={currentNoteIndex}
      totalNotes={totalNotes}
    />
  )
}
