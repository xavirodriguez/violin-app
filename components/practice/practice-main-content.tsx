'use client'

import { SheetMusicContainer } from './sheet-music-container'
import { PracticeActiveView } from './practice-active-view'
import { PracticeControls } from './practice-controls'
import { PracticeCompletion } from '@/components/practice-completion'
import { PracticeStatus, CompletedPracticeSession } from '@/lib/domain/practice'
import { ScoreViewPort } from '@/lib/ports/score-view.port'
import { usePracticeStore, useDerivedPracticeState } from '@/stores/practice-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { allExercises } from '@/lib/exercises'

interface PracticeMainContentProps {
  isZenModeEnabled: boolean
  centsTolerance: number
  sheetMusicView: 'focused' | 'full'
  setSheetMusicView: (view: 'focused' | 'full') => void
  osmd: {
    isReady: boolean
    error: string | undefined
    containerRef: import('react').RefObject<HTMLDivElement | null>
    scoreView: ScoreViewPort
    applyHeatmap?: (precisionMap: Record<number, number>) => void
  }
  sessions: CompletedPracticeSession[]
  onOpenOptions: () => void
}

/**
 * Practice workspace composition.
 *
 * Landscape tablet / desktop (`split`): score on the left (≈65%) and performance panel
 * on the right (≈35%). Portrait / phone: score on top and performance panel underneath.
 * Both regions are visible at once and only the score region scrolls internally.
 */
export function PracticeMainContent(props: PracticeMainContentProps) {
  const practiceState = usePracticeStore((s) => s.practiceState)
  const loadExercise = usePracticeStore((s) => s.loadExercise)
  const dispatch = usePracticeStore((s) => s.dispatch)
  const pauseSession = usePracticeStore((s) => s.pause)
  const paused = usePracticeStore((s) => s.paused)
  const derived = useDerivedPracticeState()
  const status = derived.status as PracticeStatus
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice

  const isCompleted = status === 'completed'
  const isPaused = paused && status === 'idle'
  const currentSession =
    props.sessions[0] && props.sessions[0].exerciseId === practiceState?.exercise.id
      ? props.sessions[0]
      : undefined

  const handleStart = () => dispatch({ type: 'START_SESSION' })

  const handlePause = () => {
    void pauseSession()
  }

  const handleEndSession = () => {
    dispatch({ type: 'STOP_SESSION' })
    if (practiceState) {
      dispatch({ type: 'LOAD_EXERCISE', payload: { exercise: practiceState.exercise } })
    }
  }

  const handleRestartAction = () => {
    if (practiceState) {
      dispatch({ type: 'LOAD_EXERCISE', payload: { exercise: practiceState.exercise } })
    }
  }

  const handleNextExercise = () => {
    if (!practiceState || allExercises.length === 0) return
    const currentIdx = allExercises.findIndex((ex) => ex.id === practiceState.exercise.id)
    const nextExercise = allExercises[(currentIdx + 1) % allExercises.length]
    loadExercise(nextExercise)
  }

  return (
    <div className="split:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] split:grid-rows-[minmax(0,1fr)] split:gap-3 grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_auto] gap-2">
      <section aria-label={copy.score} className="flex min-h-0 min-w-0 flex-col">
        <SheetMusicContainer
          status={status}
          sheetMusicView={props.sheetMusicView}
          setSheetMusicView={props.setSheetMusicView}
          osmd={props.osmd}
          practiceState={practiceState}
          currentNoteIndex={derived.currentNoteIndex}
          lastDetectedNote={derived.lastDetectedNote}
          centsTolerance={props.centsTolerance}
          zenMode={props.isZenModeEnabled}
          isPaused={isPaused}
        />
      </section>

      <section
        aria-label={copy.performancePanel}
        className="flex min-h-0 min-w-0 flex-col gap-2"
        data-testid="practice-panel"
      >
        {isCompleted ? (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <PracticeCompletion
              onRestart={handleRestartAction}
              onNextExercise={handleNextExercise}
              sessionData={currentSession}
            />
          </div>
        ) : (
          <>
            <PracticeActiveView
              status={status}
              targetNote={derived.targetNote}
              targetPitchName={derived.targetPitchName}
              lastDetectedNote={derived.lastDetectedNote ?? undefined}
              liveObservations={[]}
              holdDuration={practiceState?.holdDuration}
              perfectNoteStreak={practiceState?.perfectNoteStreak}
              zenMode={props.isZenModeEnabled}
              centsTolerance={props.centsTolerance}
            />
            <PracticeControls
              status={status}
              hasExercise={!!practiceState}
              isPaused={isPaused}
              onStart={handleStart}
              onPause={handlePause}
              onStop={handleEndSession}
              onOpenOptions={props.onOpenOptions}
            />
          </>
        )}
      </section>
    </div>
  )
}
