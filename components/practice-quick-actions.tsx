'use client'

import { RotateCcw, SkipForward, Play, Pause, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface PracticeQuickActionsProps {
  status: string
  onRepeatNote: () => void
  onRepeatMeasure: () => void
  onContinue: () => void
  onTogglePause: () => void
  onToggleZen: () => void
  isZen: boolean
}

export function PracticeQuickActions({
  status,
  onRepeatNote,
  onRepeatMeasure: _onRepeatMeasure,
  onContinue,
  onTogglePause,
  onToggleZen,
  isZen,
}: PracticeQuickActionsProps) {
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice
  const isListening = status === 'listening'
  const zenLabel = isZen ? copy.exitZenMode : copy.zenMode
  const pauseLabel = isListening ? copy.pause : copy.resume

  return (
    <div
      className="fixed right-[max(1.5rem,env(safe-area-inset-right))] bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-50 flex flex-col gap-3"
      role="region"
      aria-label={copy.zenMode}
    >
      <TooltipProvider>
        <div className="flex flex-col gap-3">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="bg-background/90 rounded-full shadow-lg backdrop-blur-sm"
                onClick={onToggleZen}
                aria-label={zenLabel}
                aria-pressed={isZen}
              >
                {isZen ? (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">{zenLabel}</TooltipContent>
          </Tooltip>

          <div
            inert={isZen || undefined}
            className={cn(
              'flex flex-col gap-3 transition-[transform,opacity] duration-200 motion-reduce:transition-none',
              isZen ? 'pointer-events-none translate-y-6 opacity-0' : 'translate-y-0 opacity-100',
            )}
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="bg-background/90 rounded-full shadow-lg backdrop-blur-sm"
                  onClick={onRepeatNote}
                  aria-label={copy.repeatNote}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">{copy.repeatNote}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="bg-background/90 rounded-full shadow-lg backdrop-blur-sm"
                  onClick={onContinue}
                  aria-label={copy.skipNote}
                >
                  <SkipForward className="h-4 w-4" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">{copy.skipNote}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="default"
                  size="icon"
                  className="h-12 w-12 rounded-full shadow-lg"
                  onClick={onTogglePause}
                  aria-label={pauseLabel}
                >
                  {isListening ? (
                    <Pause className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Play className="h-5 w-5" aria-hidden="true" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">{pauseLabel}</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </TooltipProvider>
    </div>
  )
}
