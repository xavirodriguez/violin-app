'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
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
import { PracticeMainContent } from './practice/practice-main-content'
import { PracticeOptionsDialog } from './practice/practice-options-dialog'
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
 * Practice workspace container.
 * Fills the space between the app shell edges so the score and the fingerboard stay
 * visible together; only the score region scrolls internally.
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
  const initialize = usePracticeStore((s) => s.initialize)
  const dispatch = usePracticeStore((s) => s.dispatch)

  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [isOptionsOpen, setIsOptionsOpen] = useState(false)
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)
  const [sheetMusicView, setSheetMusicView] = useState<'focused' | 'full'>('focused')
  const [isZen, setIsZen] = useState(initialZenMode)
  const [isReferencePlaying, setIsReferencePlaying] = useState(false)
  const [isMetronomeActive, setIsMetronomeActive] = useState(false)
  const bpm = usePracticeStore((s) => s.tempoConfig.bpm)
  const setTempoConfig = usePracticeStore((s) => s.setTempoConfig)
  const cancelBtnRef = useRef<HTMLButtonElement>(null)
  const beatTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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
  const {
    isReady,
    error: osmdError,
    containerRef,
    scoreView,
    applyHeatmap,
    onNoteClick,
    setZoom,
  } = useOSMDSafe(xml)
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
  const currentNoteIndexRef = useRef(derived.currentNoteIndex)

  useEffect(() => {
    currentNoteIndexRef.current = derived.currentNoteIndex
  }, [derived.currentNoteIndex])

  // Leaving the workspace pauses the session and releases audio resources while
  // keeping the current note and progress intact for an explicit resume.
  useEffect(() => {
    return () => {
      const store = usePracticeStore.getState()
      if (store.countdown !== null) {
        void store.cancelCountdown()
      } else if (store.status === 'active') {
        void store.pause()
      }
      audioPlayerService.stopAll()
    }
  }, [])

  useEffect(() => {
    if (!isReady) return
    return onNoteClick(({ noteIndex }) => {
      const clickedNote = practiceState?.exercise.notes[noteIndex]
      if (!clickedNote) return
      const freq = NoteAudioService.getFrequencyFromTargetNote(clickedNote)
      void player.playNote(freq, 1500)
    })
  }, [isReady, onNoteClick, practiceState?.exercise, player])

  useEffect(() => {
    if (!isReady) return
    setZoom(sheetMusicView === 'focused' ? 1 : 0.85)
    scoreView.sync(currentNoteIndexRef.current)
  }, [sheetMusicView, isReady, setZoom, scoreView])

  useEffect(() => {
    return () => {
      if (beatTimeoutRef.current) {
        clearTimeout(beatTimeoutRef.current)
      }
      audioPlayerService.stopAll()
    }
  }, [])

  const handleStart = useCallback(() => {
    void startWithCountdown(3)
  }, [startWithCountdown])

  const handleRestart = useCallback(() => {
    if (practiceState) {
      dispatch({ type: 'LOAD_EXERCISE', payload: { exercise: practiceState.exercise } })
    }
  }, [dispatch, practiceState])

  const handleToggleZen = useCallback(() => setIsZen((v) => !v), [])

  usePracticeLifecycle({
    dispatch,
    status: derived.status as PracticeStatus,
    currentNoteIndex: derived.currentNoteIndex,
    onToggleZenMode: handleToggleZen,
    scoreView,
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
          scoreView.sync(noteIndex)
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

  const handleOpenExercisePicker = () => {
    setIsOptionsOpen(false)
    setIsPickerOpen(true)
  }

  const handleBpmChange = (newBpm: number) => {
    const indicatedBpm = practiceState?.exercise.indicatedBpm ?? 60
    setTempoConfig({ bpm: newBpm, scale: newBpm / indicatedBpm })
    metronome.setBpm(newBpm)
  }

  const totalNotes = derived.totalNotes
  const handleRepeatNote = () => {
    if (!practiceState) return
    dispatch({ type: 'JUMP_TO_NOTE', payload: { index: practiceState.currentIndex } })
  }
  const handleContinue = () => {
    if (!practiceState) return
    const next = Math.min(practiceState.currentIndex + 1, Math.max(0, totalNotes - 1))
    dispatch({ type: 'JUMP_TO_NOTE', payload: { index: next } })
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 px-2 py-2 sm:px-4 sm:py-3">
      {countdown !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="countdown-title"
          aria-live="assertive"
          className="bg-background/85 fixed inset-0 z-50 flex items-center justify-center overscroll-contain backdrop-blur-md"
        >
          <div className="space-y-5 px-6 text-center">
            <h2
              id="countdown-title"
              className="text-primary text-2xl font-semibold tracking-widest text-balance uppercase"
            >
              {t.countdownTitle}
            </h2>
            <div className="text-foreground text-8xl font-black tabular-nums sm:text-9xl">
              {countdown}
            </div>
            <p className="text-muted-foreground text-sm">{t.countdownSubtitle}</p>
            <div>
              <Button
                ref={cancelBtnRef}
                variant="outline"
                onClick={() => void cancelCountdown()}
                className="h-11 px-5"
              >
                {t.cancelEsc}
              </Button>
            </div>
          </div>
        </div>
      )}

      <PracticeStatusHeader />

      <PracticeMainContent
        isZenModeEnabled={isZen}
        centsTolerance={centsTolerance}
        sheetMusicView={sheetMusicView}
        setSheetMusicView={setSheetMusicView}
        osmd={{
          isReady,
          error: osmdError,
          containerRef,
          scoreView,
          applyHeatmap,
        }}
        sessions={sessions}
        onOpenOptions={() => setIsOptionsOpen(true)}
      />

      <PracticeOptionsDialog
        open={isOptionsOpen}
        onOpenChange={setIsOptionsOpen}
        exerciseName={practiceState?.exercise.name}
        indicatedBpm={practiceState?.exercise.indicatedBpm ?? 60}
        bpm={bpm}
        onBpmChange={handleBpmChange}
        isMetronomeActive={isMetronomeActive}
        visualBeat={visualBeat}
        onToggleMetronome={() => void handleToggleMetronome()}
        onPlayReference={() => void handlePlayReference()}
        isReferencePlaying={isReferencePlaying}
        onOpenExercisePicker={handleOpenExercisePicker}
        onRepeatNote={handleRepeatNote}
        onContinue={handleContinue}
        onToggleZen={handleToggleZen}
        isZen={isZen}
        onOpenShortcuts={() => {
          setIsOptionsOpen(false)
          setIsShortcutsOpen(true)
        }}
      />

      <ExercisePickerDialog
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        selectedId={practiceState?.exercise.id}
        onSelect={(exercise) => loadExercise(exercise)}
      />

      <KeyboardShortcutsDialog open={isShortcutsOpen} onOpenChange={setIsShortcutsOpen} />
    </div>
  )
}

function PracticeStatusHeader() {
  const status = usePracticeStore((s) => s.status)
  const error = usePracticeStore((s) => s.error)
  const start = usePracticeStore((s) => s.start)

  if (status === 'error') {
    const message = error?.message ?? 'Unknown error'
    return (
      <div className="shrink-0">
        <AudioTroubleshooter error={message} onRetry={() => void start()} />
      </div>
    )
  }

  return null
}
