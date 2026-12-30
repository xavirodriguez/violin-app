'use client'

import { useState } from 'react'
import { Info } from 'lucide-react'
import { cn } from '@/lib/utils'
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

export function SheetMusicContainer(props: SheetMusicContainerProps) {
  const { status, sheetMusicView, setSheetMusicView, practiceState } = props
  const [showHeatmap, setShowHeatmap] = useState(true)
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice
  const onToggle = () => setSheetMusicView(sheetMusicView === 'focused' ? 'full' : 'focused')
  const showHeatmapToggle = status === 'idle' || status === 'completed'

  return (
    <div className="relative space-y-1.5">
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-center gap-3">
          <span className="text-muted-foreground truncate text-xs font-medium tracking-wider uppercase">
            {practiceState?.exercise.name ?? copy.score}
          </span>
          {showHeatmapToggle && (
            <div className="flex items-center space-x-2">
              <Switch id="heatmap-mode" checked={showHeatmap} onCheckedChange={setShowHeatmap} />
              <Label
                htmlFor="heatmap-mode"
                className="text-muted-foreground cursor-pointer text-xs"
              >
                {copy.heatmapLabel}
              </Label>
              {showHeatmap && <HeatmapLegend copy={copy} />}
            </div>
          )}
        </div>
        <ViewToggleButton view={sheetMusicView} onToggle={onToggle} />
      </div>

      <SheetMusicScrollArea {...props} showHeatmap={showHeatmap} />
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
            <span className="h-3 w-3 rounded-sm bg-green-500" aria-hidden="true" />
            <span className="text-xs tabular-nums">{copy.legendMastered}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-yellow-500" aria-hidden="true" />
            <span className="text-xs tabular-nums">{copy.legendProgress}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-red-500" aria-hidden="true" />
            <span className="text-xs tabular-nums">{copy.legendReinforce}</span>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

function SheetMusicScrollArea(props: SheetMusicContainerProps & { showHeatmap: boolean }) {
  const {
    sheetMusicView,
    practiceState,
    osmd,
    currentNoteIndex,
    status,
    showHeatmap,
    lastDetectedNote,
    centsTolerance = 20,
  } = props
  const heightClass = sheetMusicView === 'focused' ? 'h-[320px] lg:h-[360px]' : 'max-h-[75vh]'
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
      className={cn(
        'relative overflow-y-auto overscroll-contain rounded-lg transition-[height,max-height] duration-300 motion-reduce:transition-none',
        heightClass,
      )}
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
