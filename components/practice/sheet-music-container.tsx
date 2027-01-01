'use client'

import { useState } from 'react'
import { Info } from 'lucide-react'
import { PracticeState, DetectedNote } from '@/lib/domain/practice'
import { Note } from '@/lib/domain/exercise'
import { formatPitchName } from '@/lib/practice-core'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import {
  SheetMusicAnnotations,
  type LivePitchHintStatus,
} from '@/components/sheet-music-annotations'
import { SheetMusicView } from './sheet-music-view'
import { ScoreViewPort } from '@/lib/ports/score-view.port'
import { ViewToggleButton } from './view-toggle-button'
import { PausedBadge } from './practice-controls'
import { PrecisionHeatmap } from './heatmap/precision-heatmap'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface SheetMusicContainerProps {
  status: string
  sheetMusicView: 'focused' | 'full'
  setSheetMusicView: (v: 'focused' | 'full') => void
  practiceState: PracticeState | undefined
  osmd: {
    isReady: boolean
    error: string | undefined
    containerRef: import('react').RefObject<HTMLDivElement | null>
    scoreView: ScoreViewPort
    applyHeatmap?: (precisionMap: Record<number, number>) => void
  }
  currentNoteIndex: number
  lastDetectedNote?: DetectedNote
  centsTolerance?: number
  zenMode?: boolean
  isPaused?: boolean
}

function deriveLivePitchStatus(params: {
  status: string
  targetNote: Note | undefined
  lastDetectedNote: DetectedNote | undefined
  centsTolerance: number
}): LivePitchHintStatus {
  const { status, targetNote, lastDetectedNote, centsTolerance } = params
  const isActive = status === 'listening' || status === 'validating' || status === 'correct'
  if (!isActive || !targetNote || !lastDetectedNote?.pitch) return 'idle'

  const targetPitch = formatPitchName(targetNote.pitch)
  if (lastDetectedNote.pitch !== targetPitch) return 'wrong'
  if (Math.abs(lastDetectedNote.cents) < centsTolerance) return 'in-tune'
  return lastDetectedNote.cents < 0 ? 'flat' : 'sharp'
}

/**
 * Score region of the practice workspace. It fills the space assigned by the layout
 * and owns its own vertical scroll so the page never has to scroll.
 */
export function SheetMusicContainer(props: SheetMusicContainerProps) {
  const { sheetMusicView, setSheetMusicView, practiceState, zenMode = false } = props
  const [showHeatmap, setShowHeatmap] = useState(true)
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice
  const onToggle = () => setSheetMusicView(sheetMusicView === 'focused' ? 'full' : 'focused')

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-1.5">
      <div className="flex min-h-8 shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 px-1">
        <div className="flex min-w-0 items-center gap-2">
          <ScoreMeta
            isPaused={props.isPaused === true}
            currentNoteIndex={props.currentNoteIndex}
            totalNotes={practiceState?.exercise.notes.length ?? 0}
            exerciseName={practiceState?.exercise.name}
            zenMode={zenMode}
            copy={copy}
          />
          <HeatmapControl
            visible={(props.status === 'idle' || props.status === 'completed') && !zenMode}
            enabled={showHeatmap}
            onEnabledChange={setShowHeatmap}
            copy={copy}
          />
        </div>
        <ViewToggleButton view={sheetMusicView} onToggle={onToggle} />
      </div>

      <SheetMusicScrollArea {...props} showHeatmap={showHeatmap} />
    </div>
  )
}

function ScoreMeta({
  isPaused,
  currentNoteIndex,
  totalNotes,
  exerciseName,
  zenMode,
  copy,
}: {
  isPaused: boolean
  currentNoteIndex: number
  totalNotes: number
  exerciseName: string | undefined
  zenMode: boolean
  copy: ReturnType<typeof useTranslation>['practice']
}) {
  const currentNote = Math.min(currentNoteIndex + 1, totalNotes)
  return (
    <>
      {!zenMode && (
        <span className="text-muted-foreground truncate text-xs font-medium tracking-wider uppercase">
          {exerciseName ?? copy.score}
        </span>
      )}
      {totalNotes > 0 && (
        <span
          className="text-muted-foreground shrink-0 font-mono text-xs tabular-nums"
          aria-label={copy.progressAria
            .replace('{current}', String(currentNote))
            .replace('{total}', String(totalNotes))}
        >
          {currentNote} / {totalNotes}
        </span>
      )}
      {isPaused && <PausedBadge />}
    </>
  )
}

function HeatmapControl({
  visible,
  enabled,
  onEnabledChange,
  copy,
}: {
  visible: boolean
  enabled: boolean
  onEnabledChange: (enabled: boolean) => void
  copy: ReturnType<typeof useTranslation>['practice']
}) {
  if (!visible) return null
  return (
    <div className="flex items-center gap-2">
      <Switch id="heatmap-mode" checked={enabled} onCheckedChange={onEnabledChange} />
      <Label htmlFor="heatmap-mode" className="text-muted-foreground cursor-pointer text-xs">
        {copy.heatmapLabel}
      </Label>
      {enabled && <HeatmapLegend copy={copy} />}
    </div>
  )
}

function HeatmapLegend({ copy }: { copy: ReturnType<typeof useTranslation>['practice'] }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={copy.legendAria}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-full p-0.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent className="flex flex-col gap-2 p-3">
          <p className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase">
            {copy.legendTitle}
          </p>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[var(--pitch-perfect)]" aria-hidden="true" />
            <span className="text-xs tabular-nums">{copy.legendMastered}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[var(--pitch-close-flat)]" aria-hidden="true" />
            <span className="text-xs tabular-nums">{copy.legendProgress}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[var(--pitch-very-flat)]" aria-hidden="true" />
            <span className="text-xs tabular-nums">{copy.legendReinforce}</span>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

function SheetMusicScrollArea(props: SheetMusicContainerProps & { showHeatmap: boolean }) {
  const {
    practiceState,
    osmd,
    currentNoteIndex,
    status,
    showHeatmap,
    lastDetectedNote,
    centsTolerance = 20,
  } = props
  const annotations = practiceState ? mapAnnotations(practiceState.exercise.notes) : {}
  const targetNote = practiceState?.exercise.notes[currentNoteIndex]
  const livePitchStatus = deriveLivePitchStatus({
    status,
    targetNote,
    lastDetectedNote,
    centsTolerance,
  })
  const shouldApplyHeatmap =
    practiceState &&
    osmd.applyHeatmap &&
    showHeatmap &&
    (status === 'idle' || status === 'completed')

  return (
    <div
      data-testid="score-region"
      className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-lg"
    >
      <SheetMusicView
        musicXML={practiceState?.exercise.musicXML}
        isReady={osmd.isReady}
        error={osmd.error || undefined}
        containerRef={osmd.containerRef}
      />
      {practiceState && (
        <SheetMusicAnnotations
          annotations={annotations}
          currentNoteIndex={currentNoteIndex}
          scoreView={osmd.scoreView}
          containerRef={osmd.containerRef}
          livePitchStatus={livePitchStatus}
          centsOff={lastDetectedNote?.cents}
        />
      )}
      {shouldApplyHeatmap && (
        <PrecisionHeatmap
          exerciseId={practiceState.exercise.id}
          scoreView={osmd.scoreView}
          containerRef={osmd.containerRef}
          applyHeatmap={osmd.applyHeatmap!}
        />
      )}
    </div>
  )
}

function mapAnnotations(notes: Note[]): Record<number, NonNullable<Note['annotations']>> {
  return notes.reduce(
    (acc, note, idx) => {
      if (note.annotations) {
        acc[idx] = note.annotations
      }
      return acc
    },
    {} as Record<number, NonNullable<Note['annotations']>>,
  )
}
