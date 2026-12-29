'use client'

import { Button } from '@/components/ui/button'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { Maximize2, Minimize2 } from 'lucide-react'

/**
 * Allows toggling between focused and full views of the sheet music.
 */
export function ViewToggleButton({
  view,
  onToggle,
}: {
  view: 'focused' | 'full'
  onToggle: () => void
}) {
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice
  const isFocused = view === 'focused'

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onToggle}
      aria-pressed={!isFocused}
      className="h-7 gap-1.5 px-2 text-xs"
    >
      {isFocused ? (
        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {isFocused ? copy.expandView : copy.compactView}
    </Button>
  )
}
