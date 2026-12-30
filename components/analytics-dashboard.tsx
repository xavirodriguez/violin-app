'use client'

import { useAnalyticsStore, type UserProgress } from '@/stores/analytics-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { getLast7DaysData, getHeatmapData } from './analytics/utils'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Download } from 'lucide-react'
import { exportSessionsToCSV, downloadCSV } from '@/lib/export/progress-exporter'
import { MetricsSection } from './analytics/MetricsSection'
import { SkillSection } from './analytics/SkillSection'
import { PracticeTimeSection } from './analytics/PracticeTimeSection'
import { HeatmapSection } from './analytics/HeatmapSection'
import { AchievementGallery } from './analytics/AchievementGallery'
import { PracticeHistoryList } from './analytics/PracticeHistoryList'
import { CurriculumMap } from './curriculum/curriculum-map'

interface AnalyticsDashboardProps {
  onOpenPractice?: () => void
}

/**
 * Organized progress dashboard with clear sub-tabs (Overview, Roadmap, Achievements)
 * to keep vertical scrolling manageable and avoid duplicate sections.
 */
export function AnalyticsDashboard({ onOpenPractice }: AnalyticsDashboardProps) {
  const { progress, getTodayStats, getStreakInfo, getSessionHistory } = useAnalyticsStore()
  const language = usePreferencesStore((s) => s.language)
  const t = useTranslation(language).analytics

  const todayStats = getTodayStats()
  const streakInfo = getStreakInfo()
  const recentSessions = getSessionHistory(7)
  const lastSession = recentSessions[0]

  const practiceTimeData = getLast7DaysData(recentSessions, language)
  const heatmapData = getHeatmapData(lastSession)
  const totalCompleted = progress.exercisesCompleted?.length ?? 0

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-foreground text-2xl font-bold text-balance">{t.title}</h2>
        <Button variant="outline" size="sm" onClick={() => handleExport()} className="gap-2">
          <Download className="h-4 w-4" aria-hidden="true" />
          {t.exportCsv}
        </Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">{t.tabOverview}</TabsTrigger>
          <TabsTrigger value="roadmap">{t.tabRoadmap}</TabsTrigger>
          <TabsTrigger value="achievements">{t.tabAchievements}</TabsTrigger>
        </TabsList>

        <TabsContent
          value="overview"
          className="focus-visible:ring-ring space-y-6 focus-visible:ring-2 focus-visible:outline-none"
        >
          <MetricsSection
            streak={streakInfo.current}
            todayDuration={todayStats.duration}
            totalSessions={progress.totalPracticeSessions}
            completedExercises={totalCompleted}
          />
          <SkillSection
            intonation={progress.intonationSkill}
            rhythm={progress.rhythmSkill}
            overall={calculateOverallProgress(progress)}
          />
          <PracticeTimeSection data={practiceTimeData} />
          <HeatmapSection data={heatmapData} />
          <PracticeHistoryList />
        </TabsContent>

        <TabsContent
          value="roadmap"
          className="focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none"
        >
          <CurriculumMap onStartExercise={onOpenPractice} />
        </TabsContent>

        <TabsContent
          value="achievements"
          className="focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none"
        >
          <AchievementGallery />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function handleExport() {
  const store = useAnalyticsStore.getState()
  const allSessions = store.getSessionHistory(365)
  const csv = exportSessionsToCSV(allSessions)
  const date = new Date().toISOString().split('T')[0]
  return downloadCSV(csv, `violin-progress-${date}.csv`)
}

function calculateOverallProgress(progress: UserProgress) {
  return progress.overallSkill
}
