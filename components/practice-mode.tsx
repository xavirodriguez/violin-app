'use client'

import { useState, useEffect, useRef } from 'react'
import {
  usePracticeStore,
  useDerivedPracticeState,
  getEffectiveCentsTolerance,
} from '@/stores/practice-store'
import { useAnalyticsStore } from '@/stores/analytics-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { KeyboardShortcutsDialog } from '@/components/keyboard-shortcuts-dialog'
import { Button } from '@/components/ui/button'
import { useOSMDSafe } from '@/hooks/use-osmd-safe'
import { AudioTroubleshooter } from './practice/AudioTroubleshooter'
import { PracticeControls } from './practice/practice-controls'
import { PracticeMainContent } from './practice/practice-main-content'
import { ExercisePickerDialog } from './practice/exercise-picker-dialog'
import { usePracticeLifecycle } from '@/hooks/use-practice-lifecycle'
import { useAudioPlayer } from '@/hooks/use-audio-player'
import { useMetronome } from '@/hooks/use-metronome'
import { NoteAudioService } from '@/lib/note-audio.service'
import { audioPlayerService } from '@/lib/audio/audio-player'
import { toast } from 'sonner'
import { PracticeStatus } from '@/lib/domain/practice'

interface PracticeModeProps {
  initialZenMode?: boolean
  onZenModeChange?: (isZen: boolean) => void
}

/**
 * Practice Studio container: keeps controls, score, and live feedback visible together
 * on laptop and tablet viewports without chained modals or layout shifts.
 */
export function PracticeMode({ initialZenMode = false, onZenModeChange }: PracticeModeProps) {
  const practiceState = usePracticeStore((s) => s.practiceState)
  const sessions = useAnalyticsStore((s) => s.sessions)
  const intonationSkill = useAnalyticsStore((s) => s.progress.intonationSkill)
  const loadExercise = usePracticeStore((s) => s.loadExercise)
  const language = usePreferencesStore((s) => s.language)
  const feedbackLevel = usePreferencesStore((s) => s.feedbackLevel)
  const t = useTranslation(language).practice
  const centsTolerance = getEffectiveCentsTolerance(feedbackLevel, intonationSkill)

  const countdown = usePracticeStore((s) => s.countdown)
  const startWithCountdown = usePracticeStore((s) => s.startWithCountdown)
  const cancelCountdown = usePracticeStore((s) => s.cancelCountdown)

  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [sheetMusicView, setSheetMusicView] = useState<'focused' | 'full'>('focused')
  const [isZen, setIsZen] = useState(initialZenMode)
  const [isReferencePlaying, setIsReferencePlaying] = useState(false)
  const [isMetronomeActive, setIsMetronomeActive] = useState(false)
  const bpm = usePracticeStore((s) => s.tempoConfig.bpm)
  const setTempoConfig = usePracticeStore((s) => s.setTempoConfig)
  const cancelBtnRef = useRef<HTMLButtonElement>(null)
  const beatTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const initialize = usePracticeStore((s) => s.initialize)
  const dispatch = usePracticeStore((s) => s.dispatch)

  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    setIsZen(initialZenMode)
  }, [initialZenMode])

  useEffect(() => {
    onZenModeChange?.(isZen)
  }, [isZen, onZenModeChange])

  useEffect(() => {
    if (countdown !== null) {
      cancelBtnRef.current?.focus()
    }
  }, [countdown])

  const xml = practiceState?.exercise.musicXML ?? ''
  const osmd = useOSMDSafe(xml)
  const player = useAudioPlayer()
  const [visualBeat, setVisualBeat] = useState(false)
  const metronome = useMetronome(() => {
    setVisualBeat(true)
    if (beatTimeoutRef.current) {
      clearTimeout(beatTimeoutRef.current)
    }
    beatTimeoutRef.current = setTimeout(() => setVisualBeat(false), 100)
  })
  const derived = useDerivedPracticeState()

  useEffect(() => {
    if (!osmd.isReady) return
    return osmd.onNoteClick(({ noteIndex }) => {
      const clickedNote = practiceState?.exercise.notes[noteIndex]
      if (!clickedNote) return
      const freq = NoteAudioService.getFrequencyFromTargetNote(clickedNote)
      void player.playNote(freq, 1500)
    })
  }, [osmd, practiceState?.exercise, player])

  useEffect(() => {
    return () => {
      if (beatTimeoutRef.current) {
        clearTimeout(beatTimeoutRef.current)
      }
      audioPlayerService.stopAll()
    }
  }, [])

  const handleStart = () => {
    void startWithCountdown(3)
  }

  const handleRestart = () => {
    if (practiceState) {
      dispatch({ type: 'LOAD_EXERCISE', payload: { exercise: practiceState.exercise } })
    }
  }

  const handleToggleZen = () => setIsZen((v) => !v)

  usePracticeLifecycle({
    dispatch,
    status: derived.status as PracticeStatus,
    currentNoteIndex: derived.currentNoteIndex,
    onToggleZenMode: handleToggleZen,
    scoreView: osmd.scoreView,
    hasExercise: !!practiceState,
    isCountdownActive: countdown !== null,
    isZenMode: isZen,
    onStartWithCountdown: handleStart,
    onCancelCountdown: () => {
      void cancelCountdown()
    },
    onRestartExercise: handleRestart,
  })

  const handlePlayReference = async () => {
    if (isReferencePlaying) {
      audioPlayerService.stopAll()
      setIsReferencePlaying(false)
      return
    }
    const exercise = practiceState?.exercise
    if (!exercise) return

    try {
      setIsReferencePlaying(true)
      await audioPlayerService.playExerciseSequence(exercise, {
        bpm,
        onNoteStart: (noteIndex) => {
          osmd.scoreView.sync(noteIndex)
        },
      })
    } catch (err) {
      console.error('[PracticeMode] Reference playback failed:', err)
      toast.error(
        language === 'es'
          ? 'No se pudo reproducir el audio de referencia'
          : 'Could not play reference audio',
      )
    } finally {
      setIsReferencePlaying(false)
    }
  }

  const handleToggleMetronome = async () => {
    try {
      await metronome.toggle(bpm)
      setIsMetronomeActive(metronome.isActive())
    } catch (err) {
      console.error('[PracticeMode] Metronome toggle failed:', err)
      toast.error(
        language === 'es' ? 'No se pudo iniciar el metrónomo' : 'Could not start metronome',
      )
    }
  }

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-4">
      {countdown !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="countdown-title"
          aria-live="assertive"
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-black/70 backdrop-blur-md"
        >
          <div className="space-y-6 text-center text-white">
            <h2
              id="countdown-title"
              className="text-2xl font-semibold tracking-widest text-balance text-amber-400 uppercase"
            >
              {t.countdownTitle}
            </h2>
            <div className="text-9xl font-black tabular-nums">{countdown}</div>
            <p className="text-sm text-white/80">{t.countdownSubtitle}</p>
            <div>
              <Button
                ref={cancelBtnRef}
                variant="outline"
                size="sm"
                onClick={() => void cancelCountdown()}
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                {t.cancelEsc}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <PracticeStatusHeader />
        {!isZen && (
          <PracticeControls
            status={derived.status as PracticeStatus}
            hasExercise={!!practiceState}
            exerciseName={practiceState?.exercise.name}
            indicatedBpm={practiceState?.exercise.indicatedBpm}
            onStart={handleStart}
            onStop={() => dispatch({ type: 'STOP_SESSION' })}
            onRestart={handleRestart}
            onOpenExercisePicker={() => setIsPickerOpen(true)}
            onPlayReference={() => void handlePlayReference()}
            isReferencePlaying={isReferencePlaying}
            onToggleMetronome={() => void handleToggleMetronome()}
            isMetronomeActive={isMetronomeActive}
            visualBeat={visualBeat}
            bpm={bpm}
            onBpmChange={(newBpm) => {
              const indicatedBpm = practiceState?.exercise.indicatedBpm ?? 60
              setTempoConfig({ bpm: newBpm, scale: newBpm / indicatedBpm })
              metronome.setBpm(newBpm)
            }}
            progress={derived.progress}
            currentNoteIndex={derived.currentNoteIndex}
            totalNotes={derived.totalNotes}
          />
        )}

        <PracticeMainContent
          isZenModeEnabled={isZen}
          centsTolerance={centsTolerance}
          sheetMusicView={sheetMusicView}
          setSheetMusicView={setSheetMusicView}
          osmd={{
            isReady: osmd.isReady,
            error: osmd.error,
            containerRef: osmd.containerRef,
            scoreView: osmd.scoreView,
            applyHeatmap: osmd.applyHeatmap,
          }}
          sessions={sessions}
          onToggleZenMode={handleToggleZen}
        />

        <ExercisePickerDialog
          open={isPickerOpen}
          onOpenChange={setIsPickerOpen}
          selectedId={practiceState?.exercise.id}
          onSelect={(exercise) => loadExercise(exercise)}
        />

        <KeyboardShortcutsDialog />
      </div>
    </div>
  )
}

function PracticeStatusHeader() {
  const status = usePracticeStore((s) => s.status)
  const error = usePracticeStore((s) => s.error)
  const start = usePracticeStore((s) => s.start)

  if (status === 'error') {
    const message = error?.message ?? 'Unknown error'
    return <AudioTroubleshooter error={message} onRetry={() => void start()} />
  }

  return null
}
