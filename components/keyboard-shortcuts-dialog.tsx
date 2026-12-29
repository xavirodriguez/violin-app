'use client'

import { useEffect, useState } from 'react'
import { HelpCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'

interface ShortcutEntry {
  keys: string[]
  description: string
}

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="bg-muted text-muted-foreground border-border inline-flex min-w-[1.5rem] items-center justify-center rounded border px-1.5 py-0.5 font-mono text-xs font-medium shadow-xs">
      {children}
    </kbd>
  )
}

/**
 * Dialog component that displays available keyboard shortcuts in practice mode.
 */
export function KeyboardShortcutsDialog() {
  const [open, setOpen] = useState(false)
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice

  const shortcuts: ShortcutEntry[] = [
    { keys: [copy.spaceKey], description: copy.shortcutSpace },
    { keys: ['R'], description: copy.shortcutR },
    { keys: ['C'], description: copy.shortcutC },
    { keys: ['Z'], description: copy.shortcutZ },
    { keys: ['Esc'], description: copy.shortcutEsc },
    { keys: ['?'], description: copy.shortcutHelp },
  ]

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA'
      if (isInput) return

      if (e.key === '?') {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-[max(1.5rem,env(safe-area-inset-left))] z-40 rounded-full shadow-lg"
        onClick={() => setOpen(true)}
        aria-label={copy.shortcutsOpen}
      >
        <HelpCircle className="h-5 w-5" aria-hidden="true" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overscroll-contain sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-balance">{copy.shortcutsTitle}</DialogTitle>
            <DialogDescription>{copy.shortcutsDesc}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {shortcuts.map((shortcut) => (
              <div key={shortcut.description} className="flex items-center justify-between gap-4">
                <span className="text-sm">{shortcut.description}</span>
                <div className="flex shrink-0 items-center gap-1">
                  {shortcut.keys.map((key, keyIndex) => (
                    <span key={key} className="flex items-center gap-1">
                      {keyIndex > 0 && (
                        <span className="text-muted-foreground text-xs" aria-hidden="true">
                          +
                        </span>
                      )}
                      <Kbd>{key}</Kbd>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
