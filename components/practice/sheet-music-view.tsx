'use client'

import { Card } from '@/components/ui/card'
import { SheetMusic } from '@/components/sheet-music'
import { ErrorBoundary } from '@/components/error-boundary'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'

/**
 * Display for musical notation using OpenSheetMusicDisplay.
 */
export function SheetMusicView({
  musicXML,
  isReady,
  error,
  containerRef,
}: {
  musicXML?: string
  isReady: boolean
  error: string | undefined
  containerRef: React.RefObject<HTMLDivElement | null>
}) {
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice

  if (!musicXML) return null

  return (
    <Card className="p-4 sm:p-6">
      <ErrorBoundary
        fallback={
          <div role="alert" className="text-destructive py-8 text-center text-sm font-medium">
            {copy.failedScore}
          </div>
        }
      >
        <SheetMusic containerRef={containerRef} isReady={isReady} error={error} />
      </ErrorBoundary>
    </Card>
  )
}
