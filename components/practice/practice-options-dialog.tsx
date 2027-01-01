'use client'

import {
  Eye,
  EyeOff,
  Keyboard,
  ListMusic,
  RotateCcw,
  SkipForward,
  Timer,
  Volume2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AudioInputMeter } from '@/components/ui/audio-input-meter'
import { ReferenceTones } from '@/components/tuner/ReferenceTones'
import { usePracticeStore } from '@/stores/practice-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface PracticeOptionsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  exerciseName?: string
  indicatedBpm: number
  bpm: number
  onBpmChange: (bpm: number) => void
  isMetronomeActive: boolean
  visualBeat: boolean
  onToggleMetronome: () => void
  onPlayReference: () => void
  isReferencePlaying: boolean
  onOpenExercisePicker: () => void
  onRepeatNote: () => void
  onContinue: () => void
  onToggleZen: () => void
  isZen: boolean
  onOpenShortcuts: () => void
}

type PracticeCopy = ReturnType<typeof useTranslation>['practice']

/**
 * Secondary practice tools (reference playback, metronome, exercise switching,
 * reference tones, note navigation and focus mode) grouped behind one contextual panel.
 */
export function PracticeOptionsDialog(props: PracticeOptionsDialogProps) {
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="bg-card border-border max-h-[85dvh] overflow-y-auto overscroll-contain sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="text-foreground text-balance">{copy.optionsTitle}</DialogTitle>
          <DialogDescription className="sr-only">{copy.optionsTitle}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 py-2">
          <ExerciseSection
            exerciseName={props.exerciseName}
            onOpenExercisePicker={props.onOpenExercisePicker}
            copy={copy}
          />
          <PlaybackSection
            onPlayReference={props.onPlayReference}
            isReferencePlaying={props.isReferencePlaying}
            onRepeatNote={props.onRepeatNote}
            onContinue={props.onContinue}
            copy={copy}
          />
          <MetronomeSection
            indicatedBpm={props.indicatedBpm}
            bpm={props.bpm}
            onBpmChange={props.onBpmChange}
            isMetronomeActive={props.isMetronomeActive}
            visualBeat={props.visualBeat}
            onToggleMetronome={props.onToggleMetronome}
            copy={copy}
          />
          <section className="space-y-2">
            <ReferenceTones />
          </section>
          <MiscSection
            onToggleZen={props.onToggleZen}
            isZen={props.isZen}
            onOpenShortcuts={props.onOpenShortcuts}
            copy={copy}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
      {children}
    </h3>
  )
}

function ExerciseSection({
  exerciseName,
  onOpenExercisePicker,
  copy,
}: {
  exerciseName?: string
  onOpenExercisePicker: () => void
  copy: PracticeCopy
}) {
  return (
    <section className="space-y-2">
      <SectionTitle>{copy.pickerTitle}</SectionTitle>
      <Button
        variant="outline"
        onClick={onOpenExercisePicker}
        className="h-11 w-full justify-start gap-2"
        title={exerciseName}
        aria-label={exerciseName ? `${copy.pickerTitle}: ${exerciseName}` : copy.pickerTitle}
      >
        <ListMusic className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{exerciseName ?? copy.change}</span>
      </Button>
    </section>
  )
}

function PlaybackSection({
  onPlayReference,
  isReferencePlaying,
  onRepeatNote,
  onContinue,
  copy,
}: {
  onPlayReference: () => void
  isReferencePlaying: boolean
  onRepeatNote: () => void
  onContinue: () => void
  copy: PracticeCopy
}) {
  const analyser = usePracticeStore((s) => s.analyser)

  return (
    <section className="space-y-2">
      <SectionTitle>{copy.listen}</SectionTitle>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={onPlayReference}
          className="h-11 gap-1.5"
          aria-pressed={isReferencePlaying}
        >
          <Volume2
            className={cn('h-4 w-4', isReferencePlaying && 'text-primary')}
            aria-hidden="true"
          />
          {isReferencePlaying ? copy.stopListen : copy.listen}
        </Button>
        <Button variant="outline" onClick={onRepeatNote} className="h-11 gap-1.5">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {copy.repeatNote}
        </Button>
        <Button variant="outline" onClick={onContinue} className="h-11 gap-1.5">
          <SkipForward className="h-4 w-4" aria-hidden="true" />
          {copy.skipNote}
        </Button>
      </div>
      {analyser && (
        <div className="pt-1">
          <AudioInputMeter analyser={analyser} label={copy.input} />
        </div>
      )}
    </section>
  )
}

function MetronomeSection({
  indicatedBpm,
  bpm,
  onBpmChange,
  isMetronomeActive,
  visualBeat,
  onToggleMetronome,
  copy,
}: {
  indicatedBpm: number
  bpm: number
  onBpmChange: (bpm: number) => void
  isMetronomeActive: boolean
  visualBeat: boolean
  onToggleMetronome: () => void
  copy: PracticeCopy
}) {
  return (
    <section className="space-y-2">
      <SectionTitle>{copy.toggleMetronome}</SectionTitle>
      <div className="flex items-center gap-3">
        <Button
          onClick={onToggleMetronome}
          variant={isMetronomeActive ? 'default' : 'outline'}
          className={cn(
            'h-11 shrink-0 gap-2',
            visualBeat && isMetronomeActive && 'ring-primary ring-2',
          )}
          aria-label={copy.toggleMetronome}
          aria-pressed={isMetronomeActive}
        >
          <Timer className="h-4 w-4" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold tabular-nums">{bpm}&nbsp;BPM</span>
        </Button>
        <Slider
          value={[bpm]}
          min={40}
          max={200}
          step={1}
          onValueChange={([val]) => onBpmChange(val)}
          className="flex-1"
          aria-label={copy.tempoBpm}
        />
      </div>
      <div className="flex items-center gap-1.5">
        {[0.5, 0.75, 1.0].map((scale) => (
          <Button
            key={scale}
            variant="ghost"
            size="sm"
            className="h-9 px-2 font-mono text-xs tabular-nums"
            onClick={() => onBpmChange(Math.round(indicatedBpm * scale))}
          >
            {Math.round(scale * 100)}%
          </Button>
        ))}
      </div>
      {isMetronomeActive && (
        <p className="text-muted-foreground text-xs leading-relaxed">{copy.headphones}</p>
      )}
    </section>
  )
}

function MiscSection({
  onToggleZen,
  isZen,
  onOpenShortcuts,
  copy,
}: {
  onToggleZen: () => void
  isZen: boolean
  onOpenShortcuts: () => void
  copy: PracticeCopy
}) {
  return (
    <section className="grid gap-2 sm:grid-cols-2">
      <Button
        variant="outline"
        onClick={onToggleZen}
        className="h-11 justify-start gap-2"
        aria-pressed={isZen}
      >
        {isZen ? (
          <Eye className="h-4 w-4" aria-hidden="true" />
        ) : (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        )}
        {isZen ? copy.exitZenMode : copy.zenMode}
      </Button>
      <Button variant="outline" onClick={onOpenShortcuts} className="h-11 justify-start gap-2">
        <Keyboard className="h-4 w-4" aria-hidden="true" />
        {copy.shortcutsOpen}
      </Button>
    </section>
  )
}
