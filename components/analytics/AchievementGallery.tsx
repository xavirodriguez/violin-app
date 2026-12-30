'use client'

import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useAnalyticsStore } from '@/stores/analytics-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import {
  ACHIEVEMENT_DEFINITIONS,
  AchievementDefinition,
} from '@/lib/achievements/achievement-definitions'
import { getAchievementProgress } from '@/lib/achievements/achievement-checker'
import { Trophy, Lock, Star, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

const CATEGORIES = ['streak', 'accuracy', 'practice', 'mastery', 'exploration'] as const

/**
 * Unified dark-theme achievement gallery combining next milestones progress bars
 * and all categorized badges without duplicating sections.
 */
export function AchievementGallery() {
  const { progress, currentSession, currentPerfectStreak, sessions } = useAnalyticsStore()
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).analytics
  const unlockedIds = new Set(progress.achievements.map((a) => a.id))

  const stats = {
    currentSession: {
      correctNotes: currentSession?.notesCompleted || 0,
      perfectNoteStreak: currentPerfectStreak,
      accuracy: currentSession?.accuracy || 0,
      durationMs: currentSession ? Math.max(0, Date.now() - currentSession.startTimeMs) : 0,
      exerciseId: currentSession?.exerciseId || '',
    },
    totalSessions: sessions.length,
    totalPracticeDays: Math.max(1, progress.currentStreak),
    currentStreak: progress.currentStreak,
    longestStreak: progress.longestStreak,
    exercisesCompleted: progress.exercisesCompleted || [],
    totalPracticeTimeMs: progress.totalPracticeTime * 1000,
    averageAccuracy: progress.overallSkill,
    totalNotesCompleted: sessions.reduce((sum, s) => sum + s.notesCompleted, 0),
  }

  const nextMilestones = ACHIEVEMENT_DEFINITIONS.filter((def) => !unlockedIds.has(def.id)).slice(
    0,
    3,
  )

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-400" aria-hidden="true" />
          <h3 className="text-foreground text-xl font-bold text-balance">{t.galleryTitle}</h3>
        </div>
        <div className="text-muted-foreground text-sm font-medium tabular-nums">
          {unlockedIds.size} / {ACHIEVEMENT_DEFINITIONS.length} {t.unlocked}
        </div>
      </div>

      {nextMilestones.length > 0 && (
        <section className="space-y-3">
          <h4 className="text-muted-foreground border-border border-b pb-2 text-xs font-bold tracking-widest uppercase">
            {t.nextMilestones}
          </h4>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {nextMilestones.map((def) => {
              const progressVal = Math.round(getAchievementProgress(def, stats))
              return (
                <Card key={def.id} className="space-y-3 p-4">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl" aria-hidden="true">
                      {def.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-foreground truncate text-sm font-semibold">
                        {def.name}
                      </div>
                      <div className="text-muted-foreground line-clamp-2 text-xs">
                        {def.description}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-muted-foreground flex justify-between text-xs tabular-nums">
                      <span>{t.progress}</span>
                      <span>{progressVal}%</span>
                    </div>
                    <Progress
                      value={progressVal}
                      aria-label={`${def.name}: ${progressVal}%`}
                      className="h-1.5"
                    />
                  </div>
                </Card>
              )
            })}
          </div>
        </section>
      )}

      <div className="space-y-8">
        {CATEGORIES.map((cat) => {
          const items = ACHIEVEMENT_DEFINITIONS.filter((d) => d.category === cat)
          if (items.length === 0) return null
          const unlockedCount = items.filter((i) => unlockedIds.has(i.id)).length

          return (
            <section key={cat} className="space-y-3">
              <h4 className="text-muted-foreground border-border flex items-center justify-between border-b pb-2 text-xs font-bold tracking-widest uppercase">
                <span>{t.categories[cat]}</span>
                <Badge variant="outline" className="text-[11px] tabular-nums">
                  {unlockedCount} / {items.length}
                </Badge>
              </h4>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((def) => (
                  <AchievementCard
                    key={def.id}
                    definition={def}
                    isUnlocked={unlockedIds.has(def.id)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

function AchievementCard({
  definition,
  isUnlocked,
}: {
  definition: AchievementDefinition
  isUnlocked: boolean
}) {
  return (
    <Card
      className={cn(
        'group relative flex gap-4 overflow-hidden p-4 transition-[border-color,background-color] duration-200',
        isUnlocked
          ? 'border-amber-500/30 bg-amber-500/10 hover:border-amber-500/50'
          : 'border-border bg-muted/20 border-dashed opacity-75',
      )}
    >
      <div
        className={cn(
          'flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-3xl transition-transform group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100',
          isUnlocked ? 'bg-amber-500/20' : 'bg-muted',
        )}
      >
        {isUnlocked ? (
          <span aria-hidden="true">{definition.icon}</span>
        ) : (
          <Lock className="text-muted-foreground h-5 w-5" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-1.5">
          <p className="text-foreground truncate text-sm font-bold">{definition.name}</p>
          {isUnlocked && (
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
          )}
        </div>
        <p className="text-muted-foreground line-clamp-2 text-xs leading-relaxed">
          {definition.description}
        </p>

        <div className="mt-2">
          <Badge
            className={cn(
              'px-1.5 py-0 text-[10px] font-semibold uppercase',
              getRarityStyles(definition.rarity),
            )}
          >
            {definition.rarity}
          </Badge>
        </div>
      </div>

      {isUnlocked && definition.rarity === 'legendary' && (
        <div className="pointer-events-none absolute -top-1 -right-1">
          <Star
            className="h-7 w-7 rotate-12 fill-amber-400 text-amber-400 opacity-20"
            aria-hidden="true"
          />
        </div>
      )}
    </Card>
  )
}

function getRarityStyles(rarity: AchievementDefinition['rarity']) {
  switch (rarity) {
    case 'legendary':
      return 'bg-purple-500/20 text-purple-300 border-purple-500/30'
    case 'epic':
      return 'bg-orange-500/20 text-orange-300 border-orange-500/30'
    case 'rare':
      return 'bg-blue-500/20 text-blue-300 border-blue-500/30'
    default:
      return 'bg-muted text-muted-foreground border-border'
  }
}
