'use client'

import { FC, useEffect, useState, useRef } from 'react'
import { useTunerStore } from '@/stores/tuner-store'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useAnalyticsStore } from '@/stores/analytics-store'
import { useCalibrationStore } from '@/stores/calibration-store'
import { exportSessionsToCSV, downloadCSV } from '@/lib/export/progress-exporter'
import { useTranslation } from '@/lib/i18n'
import { FeedbackLevel } from '@/lib/user-preferences'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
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

interface SettingsDialogProps {
  isOpen: boolean
  onClose: () => void
}

const SettingsDialog: FC<SettingsDialogProps> = ({ isOpen, onClose }) => {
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

  const { initialize, reset } = useTunerStore()
  const permissionState = useTunerStore((s) => s.permissionState)
  const tunerState = useTunerStore((s) => s.state)
  const warmUpRef = useRef(false)

  useEffect(() => {
    const warmUpDevices = async () => {
      if (isOpen && !warmUpRef.current) {
        warmUpRef.current = true
        if (permissionState === 'PROMPT' && tunerState.kind === 'IDLE') {
          await initialize()
          await reset()
        }
        await loadDevices()
      } else if (isOpen) {
        await loadDevices()
      }
    }
    void warmUpDevices()
  }, [isOpen, loadDevices, permissionState, tunerState.kind, initialize, reset])

  const formattedLastCalibrated = lastCalibratedAt
    ? `${t.settings.lastCalibrated}: ${new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(new Date(lastCalibratedAt))}`
    : t.settings.neverCalibrated

  const selectableDevices = devices.filter((device) => device.deviceId.trim().length > 0)
  const selectedDeviceValue =
    deviceId && selectableDevices.some((device) => device.deviceId === deviceId) ? deviceId : ''

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-h-[85vh] overflow-y-auto overscroll-contain sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-foreground text-balance">{t.settings.title}</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {t.settings.description}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 py-4">
          {/* Audio Settings */}
          <div className="space-y-4">
            <h3 className="border-border border-b pb-2 text-sm font-semibold">
              {t.settings.audioInput}
            </h3>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="mic-select" className="text-right">
                {t.settings.microphone}
              </Label>
              <Select
                onValueChange={setDeviceId}
                value={selectedDeviceValue}
                disabled={selectableDevices.length === 0}
              >
                <SelectTrigger id="mic-select" className="col-span-3">
                  <SelectValue
                    placeholder={
                      selectableDevices.length === 0
                        ? t.settings.noDevices
                        : t.settings.selectDevice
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
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label id="sensitivity-label" className="text-right">
                {t.settings.sensitivity}
              </Label>
              <div className="col-span-3 flex items-center gap-3">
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
            </div>
          </div>

          {/* Feedback Preferences */}
          <div className="space-y-4">
            <h3 className="border-border border-b pb-2 text-sm font-semibold">
              {t.settings.feedbackPrefs}
            </h3>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="language-select" className="text-right">
                {t.settings.language}
              </Label>
              <Select value={language} onValueChange={(v) => setLanguage(v as 'en' | 'es')}>
                <SelectTrigger id="language-select" className="col-span-3">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="es">Español</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="feedback-level" className="text-right">
                {t.settings.level}
              </Label>
              <Select
                value={feedbackLevel}
                onValueChange={(v) => setFeedbackLevel(v as FeedbackLevel)}
              >
                <SelectTrigger id="feedback-level" className="col-span-3">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">
                    <span aria-hidden="true">🌱</span> {t.onboarding.beginner}
                  </SelectItem>
                  <SelectItem value="intermediate">
                    <span aria-hidden="true">🎯</span> {t.onboarding.intermediate}
                  </SelectItem>
                  <SelectItem value="advanced">
                    <span aria-hidden="true">🏆</span> {t.onboarding.advanced}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="technical-details" className="cursor-pointer">
                {t.settings.techDetails}
              </Label>
              <Switch
                id="technical-details"
                checked={showTechnicalDetails}
                onCheckedChange={toggleTechnicalDetails}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="celebrations" className="cursor-pointer">
                {t.settings.celebrations}
              </Label>
              <Switch
                id="celebrations"
                checked={enableCelebrations}
                onCheckedChange={toggleCelebrations}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="sound-feedback" className="cursor-pointer">
                {t.settings.confirmationSound}
              </Label>
              <Switch
                id="sound-feedback"
                checked={soundFeedbackEnabled}
                onCheckedChange={toggleSoundFeedback}
              />
            </div>
          </div>

          {/* Audio Calibration */}
          <div className="space-y-3">
            <h3 className="border-border border-b pb-2 text-sm font-semibold">
              {t.settings.calibrationTitle}
            </h3>
            <div className="border-border bg-muted/30 flex items-center justify-between rounded-lg border p-3">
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
            <p className="text-muted-foreground px-1 text-xs leading-relaxed">
              {t.settings.calibrationHelp}
            </p>
          </div>

          {/* Data Export */}
          <div className="space-y-3">
            <h3 className="border-border border-b pb-2 text-sm font-semibold">
              {t.settings.dataManagement}
            </h3>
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
          </div>

          {/* Reset Data */}
          <div className="space-y-3">
            <h3 className="border-border border-b pb-2 text-sm font-semibold text-red-400">
              {t.common.dangerZone}
            </h3>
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
          </div>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="default">
              {t.settings.done}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default SettingsDialog
