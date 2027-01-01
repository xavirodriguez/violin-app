'use client'

import { useEffect, useState } from 'react'
import { useTunerStore } from '@/stores/tuner-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useAnalyticsStore } from '@/stores/analytics-store'
import { useCalibrationStore } from '@/stores/calibration-store'
import { exportSessionsToCSV, downloadCSV } from '@/lib/export/progress-exporter'
import { useTranslation } from '@/lib/i18n'
import { FeedbackLevel } from '@/lib/user-preferences'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

function SettingsSection({
  title,
  children,
  className,
  titleClassName,
}: {
  title: string
  children: React.ReactNode
  className?: string
  titleClassName?: string
}) {
  return (
    <Card className={cn('space-y-4 p-4 sm:p-5', className)}>
      <h3 className={cn('text-sm font-semibold', titleClassName)}>{title}</h3>
      {children}
    </Card>
  )
}

function FieldRow({
  label,
  htmlFor,
  labelId,
  children,
}: {
  label: string
  htmlFor?: string
  labelId?: string
  children: React.ReactNode
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:items-center">
      <Label htmlFor={htmlFor} id={labelId} className="text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  )
}

/**
 * Settings destination content. Shared preferences, audio input and data controls
 * live here so they are reachable from the persistent navigation.
 */
export default function SettingsPanel() {
  const { devices, deviceId, sensitivity, loadDevices, setDeviceId, setSensitivity } =
    useTunerStore()
  const { sessions } = useAnalyticsStore()
  const { noiseFloor, lastCalibratedAt, calibrate } = useCalibrationStore()

  const {
    language,
    feedbackLevel,
    showTechnicalDetails,
    enableCelebrations,
    soundFeedbackEnabled,
    setLanguage,
    setFeedbackLevel,
    toggleTechnicalDetails,
    toggleCelebrations,
    toggleSoundFeedback,
  } = usePreferencesStore()

  const t = useTranslation(language)
  const [isCalibrating, setIsCalibrated] = useState(false)

  // Settings is a main destination: list available devices without prompting for the microphone.
  // Labels appear once microphone access has been granted from the Tuner or Practice.
  useEffect(() => {
    void loadDevices()
  }, [loadDevices])

  const formattedLastCalibrated = lastCalibratedAt
    ? `${t.settings.lastCalibrated}: ${new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(new Date(lastCalibratedAt))}`
    : t.settings.neverCalibrated

  const selectableDevices = devices.filter((device) => device.deviceId.trim().length > 0)
  const selectedDeviceValue =
    deviceId && selectableDevices.some((device) => device.deviceId === deviceId) ? deviceId : ''

  return (
    <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-6">
      <header className="mb-5 space-y-1">
        <h2 className="text-foreground text-xl font-bold text-balance sm:text-2xl">
          {t.settings.title}
        </h2>
        <p className="text-muted-foreground text-sm leading-relaxed">{t.settings.description}</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2 md:items-start">
        <SettingsSection title={t.settings.audioInput}>
          <FieldRow label={t.settings.microphone} htmlFor="mic-select">
            <Select
              onValueChange={setDeviceId}
              value={selectedDeviceValue}
              disabled={selectableDevices.length === 0}
            >
              <SelectTrigger id="mic-select" className="w-full">
                <SelectValue
                  placeholder={
                    selectableDevices.length === 0 ? t.settings.noDevices : t.settings.selectDevice
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {selectableDevices.length === 0 ? (
                  <SelectItem value="none" disabled>
                    {t.settings.noDevices}
                  </SelectItem>
                ) : (
                  selectableDevices.map((device, index) => (
                    <SelectItem key={device.deviceId} value={device.deviceId}>
                      {device.label || `${t.settings.microphone} ${index + 1}`}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </FieldRow>

          <FieldRow label={t.settings.sensitivity} labelId="sensitivity-label">
            <div className="flex items-center gap-3">
              <Slider
                aria-labelledby="sensitivity-label"
                value={[sensitivity]}
                onValueChange={(value) => setSensitivity(value[0])}
                max={100}
                step={1}
                className="flex-1"
              />
              <span className="text-muted-foreground w-9 text-right font-mono text-xs tabular-nums">
                {sensitivity}%
              </span>
            </div>
          </FieldRow>
        </SettingsSection>

        <SettingsSection title={t.settings.feedbackPrefs}>
          <FieldRow label={t.settings.language} htmlFor="language-select">
            <Select value={language} onValueChange={(v) => setLanguage(v as 'en' | 'es')}>
              <SelectTrigger id="language-select" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="es">Español</SelectItem>
                <SelectItem value="en">English</SelectItem>
              </SelectContent>
            </Select>
          </FieldRow>

          <FieldRow label={t.settings.level} htmlFor="feedback-level">
            <Select
              value={feedbackLevel}
              onValueChange={(v) => setFeedbackLevel(v as FeedbackLevel)}
            >
              <SelectTrigger id="feedback-level" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="beginner">{t.onboarding.beginner}</SelectItem>
                <SelectItem value="intermediate">{t.onboarding.intermediate}</SelectItem>
                <SelectItem value="advanced">{t.onboarding.advanced}</SelectItem>
              </SelectContent>
            </Select>
          </FieldRow>

          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="technical-details" className="cursor-pointer">
              {t.settings.techDetails}
            </Label>
            <Switch
              id="technical-details"
              checked={showTechnicalDetails}
              onCheckedChange={toggleTechnicalDetails}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="celebrations" className="cursor-pointer">
              {t.settings.celebrations}
            </Label>
            <Switch
              id="celebrations"
              checked={enableCelebrations}
              onCheckedChange={toggleCelebrations}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="sound-feedback" className="cursor-pointer">
              {t.settings.confirmationSound}
            </Label>
            <Switch
              id="sound-feedback"
              checked={soundFeedbackEnabled}
              onCheckedChange={toggleSoundFeedback}
            />
          </div>
        </SettingsSection>

        <SettingsSection title={t.settings.calibrationTitle}>
          <div className="border-border bg-muted/30 flex items-center justify-between gap-3 rounded-lg border p-3">
            <div className="space-y-0.5">
              <div className="text-foreground text-xs font-semibold">
                {t.settings.backgroundNoise}
              </div>
              <div className="text-muted-foreground text-[11px]">{formattedLastCalibrated}</div>
            </div>
            <div className="text-right">
              <div className="text-foreground font-mono text-sm font-bold tabular-nums">
                {(noiseFloor * 1000).toFixed(2)}&nbsp;{t.settings.units}
              </div>
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs disabled:opacity-50"
                disabled={isCalibrating}
                onClick={async () => {
                  setIsCalibrated(true)
                  try {
                    await calibrate()
                  } finally {
                    setIsCalibrated(false)
                  }
                }}
              >
                {isCalibrating ? t.settings.calibrating : t.settings.recalibrate}
              </Button>
            </div>
          </div>
          <p className="text-muted-foreground text-xs leading-relaxed">
            {t.settings.calibrationHelp}
          </p>
        </SettingsSection>

        <div className="space-y-4">
          <SettingsSection title={t.settings.dataManagement}>
            <Button
              variant="outline"
              className="w-full gap-2"
              onClick={() => {
                const csv = exportSessionsToCSV(sessions)
                downloadCSV(
                  csv,
                  `violin-mentor-export-${new Date().toISOString().split('T')[0]}.csv`,
                )
              }}
            >
              {t.settings.exportHistory}
            </Button>
          </SettingsSection>

          <SettingsSection
            title={t.common.dangerZone}
            className="border-destructive/40"
            titleClassName="text-destructive"
          >
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="w-full">
                  {t.common.reset}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t.common.reset}</AlertDialogTitle>
                  <AlertDialogDescription>{t.common.confirmReset}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      localStorage.clear()
                      window.location.reload()
                    }}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {t.common.reset}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </SettingsSection>
        </div>
      </div>
    </div>
  )
}
