'use client'

import React from 'react'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'

interface SheetMusicProps {
  containerRef: React.RefObject<HTMLDivElement | null>
  isReady: boolean
  error: string | undefined
}

/**
 * Renders the visual container and loading/error states for sheet music.
 */
export function SheetMusic({ containerRef, isReady, error }: SheetMusicProps) {
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice

  if (error) {
    return (
      <div
        role="alert"
        className="border-destructive/30 bg-destructive/10 flex min-h-[200px] w-full items-center justify-center rounded-lg border p-6 text-center"
      >
        <div className="space-y-1">
          <p className="text-destructive font-semibold">{copy.failedScore}</p>
          <p className="text-muted-foreground text-sm">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-[200px] w-full rounded-lg bg-neutral-100 shadow-md">
      {!isReady && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 flex items-center justify-center"
        >
          <div className="flex items-center gap-2 text-neutral-700">
            <div
              className="border-primary h-4 w-4 animate-spin rounded-full border-2 border-t-transparent motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span className="text-sm font-medium">{copy.loadingScore}</span>
          </div>
        </div>
      )}
      <div
        ref={containerRef}
        className={`sheet-music transition-opacity duration-300 motion-reduce:transition-none ${isReady ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  )
}
