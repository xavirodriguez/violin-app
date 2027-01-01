'use client'

import { useEffect, useRef } from 'react'
import { useTunerStore } from '@/stores/tuner-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Mic, MicOff } from 'lucide-react'
import { TunerDisplay } from './tuner/TunerDisplay'
import { ReferenceTones } from './tuner/ReferenceTones'
import { AudioTroubleshooter } from './practice/AudioTroubleshooter'

/**
 * Standalone violin tuner destination with keyboard Space toggle and unified AudioTroubleshooter.
 */
export function TunerMode() {
  const {
    state,
    analyser,
    detector,
    initialize,
    retry,
    reset,
    updatePitch,
    startListening,
    detectionThreshold,
  } = useTunerStore()
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).tuner

  const isIdle = state.kind === 'IDLE'
  const isInitializing = state.kind === 'INITIALIZING'
  const isError = state.kind === 'ERROR'
  const isActive = state.kind === 'READY' || state.kind === 'LISTENING' || state.kind === 'DETECTED'
  const errorMessage = state.kind === 'ERROR' ? state.error.message : undefined

  useEffect(() => {
    if (state.kind === 'READY') {
      startListening()
    }
  }, [state.kind, startListening])

  // Leaving the tuner must never leave the microphone capturing in the background.
  useEffect(() => {
    return () => {
      void useTunerStore.getState().reset()
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if (e.key === ' ') {
        e.preventDefault()
        if (isActive) {
          void reset()
        } else if (isIdle) {
          void initialize()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isActive, isIdle, initialize, reset])

  const animationFrameRef = useRef<number>(undefined)

  useEffect(() => {
    if (!analyser || !detector || isIdle || isError) {
      return
    }

    const buffer = new Float32Array(analyser.fftSize)

    const analyze = () => {
      analyser.getFloatTimeDomainData(buffer)
      const result = detector.detectPitchWithValidation(buffer, detectionThreshold, true)
      updatePitch(result.pitchHz, result.confidence)
      animationFrameRef.current = requestAnimationFrame(analyze)
    }

    analyze()

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [analyser, detector, isIdle, isError, updatePitch, detectionThreshold])

  return (
    <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-5">
      <div className="space-y-4">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-foreground text-xl font-bold text-balance sm:text-2xl">
              {t.title}
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed">{t.subtitle}</p>
          </div>
        </header>

        <ReferenceTones />

        {isError ? (
          <AudioTroubleshooter error={errorMessage} onRetry={() => void retry()} />
        ) : (
          <Card className="p-5 sm:p-8">
            {isIdle && (
              <div className="space-y-4 text-center">
                <Mic className="text-muted-foreground mx-auto h-12 w-12" aria-hidden="true" />
                <div>
                  <h3 className="text-foreground mb-2 text-lg font-semibold text-balance sm:text-xl">
                    {t.readyToTune}
                  </h3>
                  <p className="text-muted-foreground mb-5 text-sm leading-relaxed">
                    {t.readyDesc}
                  </p>
                  <Button onClick={() => void initialize()} size="lg" className="h-12 gap-2 px-6">
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    {t.startTuner}
                  </Button>
                </div>
              </div>
            )}

            {isInitializing && (
              <div role="status" aria-live="polite" className="space-y-4 text-center">
                <div
                  className="border-primary mx-auto h-14 w-14 animate-spin rounded-full border-4 border-t-transparent motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <p className="text-muted-foreground text-sm">{t.initializing}</p>
              </div>
            )}

            {isActive && (
              <div className="space-y-8">
                <TunerDisplay />

                <div className="border-border flex justify-center border-t pt-6">
                  <Button
                    onClick={() => void reset()}
                    variant="outline"
                    className="h-12 gap-2 px-6"
                  >
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                    {t.stopTuner}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  )
}
