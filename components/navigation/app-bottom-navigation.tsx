'use client'

import { LayoutDashboard, Library, Music, Settings, Target } from 'lucide-react'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export type AppDestination = 'practice' | 'exercises' | 'tuner' | 'dashboard' | 'settings'

interface AppBottomNavigationProps {
  value: AppDestination
  onChange: (destination: AppDestination) => void
}

/**
 * Persistent bottom navigation for the five main destinations.
 * Sits outside the scrollable region of each destination and respects device safe areas.
 */
export function AppBottomNavigation({ value, onChange }: AppBottomNavigationProps) {
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language)

  const items = [
    { id: 'practice', label: t.common.practice, icon: Music },
    { id: 'exercises', label: t.common.exercises, icon: Library },
    { id: 'tuner', label: t.tuner.title, icon: Target },
    { id: 'dashboard', label: t.common.progress, icon: LayoutDashboard },
    { id: 'settings', label: t.settings.title, icon: Settings },
  ] as const satisfies ReadonlyArray<{
    id: AppDestination
    label: string
    icon: typeof Music
  }>

  return (
    <nav
      aria-label={t.common.mainNav}
      className="border-border bg-card shrink-0 border-t pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-5">
        {items.map((item) => {
          const isActive = value === item.id
          const Icon = item.icon
          return (
            <li key={item.id} className="flex">
              <button
                type="button"
                onClick={() => onChange(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'focus-visible:ring-ring relative flex min-h-16 w-full flex-col items-center justify-center gap-1 px-0.5 py-2 text-[11px] transition-colors focus-visible:ring-2 focus-visible:-outline-offset-2 focus-visible:outline-none sm:px-2 sm:text-xs',
                  isActive
                    ? 'text-primary font-semibold'
                    : 'text-muted-foreground hover:text-foreground font-medium',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute inset-x-5 top-0 h-0.5 rounded-full transition-colors',
                    isActive ? 'bg-primary' : 'bg-transparent',
                  )}
                />
                <Icon className={cn('h-5 w-5', isActive && 'stroke-[2.5]')} aria-hidden="true" />
                <span className="max-w-full truncate">{item.label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
