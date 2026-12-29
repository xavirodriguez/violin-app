'use client'

import { SheetMusicContainer } from './sheet-music-container'
import { PracticeActiveView } from './practice-active-view'
import { PracticeCompletion } from '@/components/practice-completion'
import { PracticeQuickActions } from '@/components/practice-quick-actions'
import { PracticeState, PracticeStatus, CompletedPracticeSession } from '@/lib/domain/practice'
import { ScoreViewPort } from '@/lib/ports/score-view.port'
import { usePracticeStore, useDerivedPracticeState } from '@/stores/practice-store'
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
  onToggleZenMode: () => void
}

/**
 * Keeps the score pinned in a stable vertical slot across ready, active, and completed states.
 */
export function PracticeMainContent(props: PracticeMainContentProps) {
  const practiceState = usePracticeStore((s) => s.practiceState)
  const loadExercise = usePracticeStore((s) => s.loadExercise)
  const dispatch = usePracticeStore.getState().dispatch
  const derived = useDerivedPracticeState()
  const { status } = derived

  const isCompleted = status === 'completed'
  const isActive = status === 'listening' || status === 'validating' || status === 'correct'
  const currentSession =
    props.sessions[0] && props.sessions[0].exerciseId === practiceState?.exercise.id
      ? props.sessions[0]
      : undefined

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
    <div className="space-y-4">
      <SheetMusicContainer
        {...props}
        practiceState={practiceState}
        status={status as PracticeStatus}
        currentNoteIndex={derived.currentNoteIndex}
        lastDetectedNote={derived.lastDetectedNote}
        centsTolerance={props.centsTolerance}
      />

      {isCompleted ? (
        <PracticeCompletion
          onRestart={handleRestartAction}
          onNextExercise={handleNextExercise}
          sessionData={currentSession}
        />
      ) : (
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
      )}

      {isActive && (
        <QuickActionsView
          status={status}
          onToggleZenMode={props.onToggleZenMode}
          isZen={props.isZenModeEnabled}
          practiceState={practiceState}
        />
      )}
    </div>
  )
}

function QuickActionsView({
  status,
  onToggleZenMode,
  isZen,
  practiceState,
}: {
  status: string
  onToggleZenMode: () => void
  isZen: boolean
  practiceState: PracticeState | undefined
}) {
  const dispatch = usePracticeStore.getState().dispatch
  const onTogglePause = () =>
    status === 'listening' || status === 'validating' || status === 'correct'
      ? dispatch({ type: 'STOP_SESSION' })
      : dispatch({ type: 'START_SESSION' })

  const onRepeatNote = () => {
    if (practiceState) {
      dispatch({ type: 'JUMP_TO_NOTE', payload: { index: practiceState.currentIndex } })
    }
  }

  const onRepeatMeasure = () => {
    if (practiceState) {
      dispatch({ type: 'JUMP_TO_NOTE', payload: { index: 0 } })
    }
  }

  const onContinue = () => {
    if (practiceState && status !== 'completed') {
      dispatch({ type: 'JUMP_TO_NOTE', payload: { index: practiceState.currentIndex + 1 } })
    }
  }

  return (
    <PracticeQuickActions
      status={status as PracticeStatus}
      onRepeatNote={onRepeatNote}
      onRepeatMeasure={onRepeatMeasure}
      onContinue={onContinue}
      onTogglePause={onTogglePause}
      onToggleZen={onToggleZenMode}
      isZen={isZen}
    />
  )
}
