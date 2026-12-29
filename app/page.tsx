'use client'

import { useState, useEffect, useCallback } from 'react'
import { TunerMode } from '@/components/tuner-mode'
import { PracticeMode } from '@/components/practice-mode'
import { AnalyticsDashboard } from '@/components/analytics-dashboard'
import SettingsDialog from '@/components/settings-dialog'
import { useTranslation } from '@/lib/i18n'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useCurriculumStore } from '@/stores/curriculum-store'
import { useMasteryStore } from '@/stores/mastery-store'
import { useAnalyticsStore } from '@/stores/analytics-store'
import { usePracticeStore } from '@/stores/practice-store'
import { useAudioPlayer } from '@/hooks/use-audio-player'
import { INITIAL_CURRICULUM } from '@/lib/curriculum/content'
import { allExercises } from '@/lib/exercises'
import { Music, Target, LayoutDashboard, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

type AppMode = 'practice' | 'tuner' | 'dashboard'

const VALID_MODES: readonly AppMode[] = ['practice', 'tuner', 'dashboard']

const OPEN_STRING_TONES = [
  { label: 'G', note: 'G3', freq: 196.0 },
  { label: 'D', note: 'D4', freq: 293.66 },
  { label: 'A', note: 'A4', freq: 440.0 },
  { label: 'E', note: 'E5', freq: 659.25 },
] as const

function updateQueryParams(updates: Record<string, string | null>) {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  for (const [key, value] of Object.entries(updates)) {
    if (value === null || value === '') {
      url.searchParams.delete(key)
    } else {
      url.searchParams.set(key, value)
    }
  }
  window.history.replaceState(null, '', url.toString())
}

/**
 * The main component for the home page.
 * @remarks Opens directly into Practice Studio so the score and controls are immediately ready.
 */
export default function Home() {
  const [mode, setMode] = useState<AppMode>('practice')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isZenMode, setIsZenMode] = useState(false)
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language)
  const player = useAudioPlayer()
  const initializeCurriculum = useCurriculumStore((s) => s.initializeCurriculum)
  const curriculumUnits = useCurriculumStore((s) => s.units)
  const calculateMastery = useMasteryStore((s) => s.calculateMastery)
  const totalSessions = useAnalyticsStore((s) => s.progress.totalPracticeSessions)
  const activeExerciseId = usePracticeStore((s) => s.practiceState?.exercise.id)
  const loadExercise = usePracticeStore((s) => s.loadExercise)

  const freqFormatter = new Intl.NumberFormat(language, { maximumFractionDigits: 0 })

  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search)
      const tab = params.get('tab') as AppMode | null
      if (tab && VALID_MODES.includes(tab)) {
        setMode(tab)
      }
      if (params.get('zen') === '1') {
        setIsZenMode(true)
      }
      const exId = params.get('exercise')
      if (exId) {
        const match = allExercises.find((ex) => ex.id === exId)
        if (match) loadExercise(match)
      }
    }
    syncFromUrl()
    window.addEventListener('popstate', syncFromUrl)
    return () => window.removeEventListener('popstate', syncFromUrl)
  }, [loadExercise])

  const handleModeChange = useCallback((nextMode: AppMode) => {
    setMode(nextMode)
    updateQueryParams({ tab: nextMode === 'practice' ? null : nextMode })
  }, [])

  const handleZenModeChange = useCallback((zen: boolean) => {
    setIsZenMode(zen)
    updateQueryParams({ zen: zen ? '1' : null })
  }, [])

  useEffect(() => {
    if (activeExerciseId) {
      updateQueryParams({ exercise: activeExerciseId })
    }
  }, [activeExerciseId])

  useEffect(() => {
    calculateMastery()
  }, [totalSessions, curriculumUnits, calculateMastery])

  useEffect(() => {
    if (curriculumUnits.length === 0) {
      initializeCurriculum(INITIAL_CURRICULUM)
    }
  }, [initializeCurriculum, curriculumUnits.length])

  const showHeader = !(mode === 'practice' && isZenMode)

  return (
    <>
      <div className="bg-background flex min-h-screen flex-col">
        {showHeader && (
          <header className="border-border bg-card/90 border-b backdrop-blur-sm">
            <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Music className="text-primary h-5 w-5" aria-hidden="true" />
                  <h1 className="text-foreground text-base font-bold tracking-tight whitespace-nowrap text-balance">
                    Violin Studio
                  </h1>
                </div>

                <TooltipProvider delayDuration={300}>
                  <div
                    role="group"
                    className="border-border hidden items-center gap-1 border-l pl-3 sm:flex"
                    aria-label={t.tuner.refTonesGroup}
                  >
                    {OPEN_STRING_TONES.map((tone) => (
                      <Tooltip key={tone.note}>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 font-mono text-xs font-bold tabular-nums"
                            onClick={() => player.playNote(tone.freq, 1800)}
                            aria-label={`${t.tuner.playRefTone} ${tone.note}`}
                          >
                            {tone.label}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="tabular-nums">
                          {tone.note} ({freqFormatter.format(tone.freq)}&nbsp;Hz)
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </div>
                </TooltipProvider>
              </div>

              <div className="flex items-center gap-2">
                <TooltipProvider delayDuration={300}>
                  <Tabs value={mode} onValueChange={(value) => handleModeChange(value as AppMode)}>
                    <TabsList className="h-9">
                      <TabsTrigger value="practice" className="gap-1.5 text-xs sm:text-sm">
                        <Music className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.common.practice}
                      </TabsTrigger>
                      <TabsTrigger value="tuner" className="gap-1.5 text-xs sm:text-sm">
                        <Target className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.tuner.title}
                      </TabsTrigger>
                      <TabsTrigger value="dashboard" className="gap-1.5 text-xs sm:text-sm">
                        <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.common.progress}
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9"
                        onClick={() => setIsSettingsOpen(true)}
                        aria-label={t.settings.title}
                      >
                        <Settings className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{t.settings.title}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>
          </header>
        )}

        <main id="main-content" className="flex-1">
          {mode === 'practice' && (
            <PracticeMode initialZenMode={isZenMode} onZenModeChange={handleZenModeChange} />
          )}
          {mode === 'tuner' && <TunerMode onBackToPractice={() => handleModeChange('practice')} />}
          {mode === 'dashboard' && (
            <AnalyticsDashboard onOpenPractice={() => handleModeChange('practice')} />
          )}
        </main>
      </div>

      <SettingsDialog isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </>
  )
}
