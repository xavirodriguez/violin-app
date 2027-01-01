'use client'

import { useState, useEffect, useCallback } from 'react'
import { TunerMode } from '@/components/tuner-mode'
import { PracticeMode } from '@/components/practice-mode'
import { ExercisesScreen } from '@/components/exercises/exercises-screen'
import { AnalyticsDashboard } from '@/components/analytics-dashboard'
import SettingsPanel from '@/components/settings-dialog'
import {
  AppBottomNavigation,
  type AppDestination,
} from '@/components/navigation/app-bottom-navigation'
import { useCurriculumStore } from '@/stores/curriculum-store'
import { useMasteryStore } from '@/stores/mastery-store'
import { useAnalyticsStore } from '@/stores/analytics-store'
import { usePracticeStore } from '@/stores/practice-store'
import { INITIAL_CURRICULUM } from '@/lib/curriculum/content'
import { allExercises } from '@/lib/exercises'
import { cn } from '@/lib/utils'

const VALID_DESTINATIONS: readonly AppDestination[] = [
  'practice',
  'exercises',
  'tuner',
  'dashboard',
  'settings',
]

function destinationFromTab(tab: string | null): AppDestination | null {
  if (!tab) return null
  return VALID_DESTINATIONS.includes(tab as AppDestination) ? (tab as AppDestination) : null
}

function updateQueryParams(
  updates: Record<string, string | null>,
  mode: 'push' | 'replace' = 'replace',
) {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  for (const [key, value] of Object.entries(updates)) {
    if (value === null || value === '') {
      url.searchParams.delete(key)
    } else {
      url.searchParams.set(key, value)
    }
  }
  if (mode === 'push') {
    window.history.pushState(null, '', url.toString())
  } else {
    window.history.replaceState(null, '', url.toString())
  }
}

/**
 * Application shell: a full-viewport workspace with a persistent bottom navigation.
 * The active destination is mirrored in the `tab` query parameter so browser history works.
 */
export default function Home() {
  const [destination, setDestination] = useState<AppDestination>('practice')
  const [isZenMode, setIsZenMode] = useState(false)
  const activeExerciseId = usePracticeStore((s) => s.practiceState?.exercise.id)
  const loadExercise = usePracticeStore((s) => s.loadExercise)
  const initializeCurriculum = useCurriculumStore((s) => s.initializeCurriculum)
  const curriculumUnits = useCurriculumStore((s) => s.units)
  const calculateMastery = useMasteryStore((s) => s.calculateMastery)
  const totalSessions = useAnalyticsStore((s) => s.progress.totalPracticeSessions)

  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search)
      const tabDestination = destinationFromTab(params.get('tab'))
      if (tabDestination) {
        setDestination(tabDestination)
      } else if (params.get('tab') === null) {
        setDestination('practice')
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

  const handleDestinationChange = useCallback((next: AppDestination) => {
    setDestination(next)
    updateQueryParams({ tab: next === 'practice' ? null : next }, 'push')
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

  const isPractice = destination === 'practice'

  return (
    <div className="app-shell bg-background flex flex-col overflow-hidden">
      <main
        id="main-content"
        className={cn(
          'min-h-0 flex-1',
          isPractice ? 'overflow-hidden' : 'overflow-y-auto overscroll-contain',
        )}
      >
        {isPractice && (
          <PracticeMode initialZenMode={isZenMode} onZenModeChange={handleZenModeChange} />
        )}
        {destination === 'exercises' && (
          <ExercisesScreen onOpenPractice={() => handleDestinationChange('practice')} />
        )}
        {destination === 'tuner' && <TunerMode />}
        {destination === 'dashboard' && <AnalyticsDashboard />}
        {destination === 'settings' && <SettingsPanel />}
      </main>

      <AppBottomNavigation value={destination} onChange={handleDestinationChange} />
    </div>
  )
}
