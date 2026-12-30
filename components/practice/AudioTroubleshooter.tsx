'use client'

import React from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MicOff, ShieldAlert, Settings, ExternalLink } from 'lucide-react'
import { usePreferencesStore } from '@/stores/preferences-store'

interface AudioTroubleshooterProps {
  error?: string
  onRetry: () => void
}

const COPY = {
  es: {
    title: 'Problema de audio detectado',
    subtitle: 'No podemos escuchar tu violín. Suele resolverse rápido:',
    solutions: 'Soluciones habituales',
    permTitle: 'Permitir acceso al micrófono',
    permDesc:
      'Pulsa el icono del candado en la barra de direcciones y asegúrate de que “Micrófono” esté permitido.',
    connTitle: 'Revisar conexiones',
    connDesc:
      'Comprueba que el micrófono esté conectado y no lo esté usando otra aplicación (Zoom, Teams, etc.).',
    sysTitle: 'Revisar ajustes del sistema',
    sysDesc:
      'Abre los ajustes de sonido del equipo y verifica que el dispositivo de entrada elegido reciba señal.',
    browserTitle: 'Guía del navegador',
    browserDesc:
      'En Chrome: Configuración › Privacidad y seguridad › Configuración del sitio › Micrófono.',
    retry: 'Ya lo arreglé, reintentar',
    reload: 'Último recurso: recargar la aplicación',
  },
  en: {
    title: 'Audio Problem Detected',
    subtitle: 'We cannot hear your violin. This is usually easy to fix:',
    solutions: 'Common Solutions',
    permTitle: 'Grant Microphone Access',
    permDesc:
      'Look for the lock icon in your browser address bar and ensure “Microphone” is set to Allow.',
    connTitle: 'Check Connections',
    connDesc:
      'Make sure your microphone is plugged in and not being used by another app (like Zoom or Teams).',
    sysTitle: 'Check System Settings',
    sysDesc:
      'Open your computer Sound Settings and verify that your input device is active and receiving signal.',
    browserTitle: 'Browser Guide',
    browserDesc: 'In Chrome: Settings › Privacy and Security › Site Settings › Microphone.',
    retry: 'I fixed it, try again',
    reload: 'Last resort: Reload application',
  },
} as const

export function AudioTroubleshooter({ error, onRetry }: AudioTroubleshooterProps) {
  const language = usePreferencesStore((s) => s.language)
  const copy = COPY[language]
  const isPermissionDenied =
    error?.toLowerCase().includes('permission') || error?.toLowerCase().includes('notallowed')

  return (
    <Card
      role="alert"
      className="bg-card mx-auto max-w-2xl space-y-6 border border-amber-500/30 p-6 shadow-lg"
    >
      <div className="space-y-3 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
          <MicOff className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="text-foreground text-2xl font-bold text-balance">{copy.title}</h2>
        <p className="text-muted-foreground text-sm">{copy.subtitle}</p>
      </div>

      <div className="space-y-4">
        <h3 className="border-border text-foreground flex items-center gap-2 border-b pb-2 text-base font-semibold">
          <ShieldAlert className="h-4 w-4 text-amber-400" aria-hidden="true" />
          {copy.solutions}
        </h3>

        <div className="grid gap-3">
          <SolutionItem
            icon={ShieldAlert}
            title={isPermissionDenied ? copy.permTitle : copy.connTitle}
            description={isPermissionDenied ? copy.permDesc : copy.connDesc}
          />
          <SolutionItem icon={Settings} title={copy.sysTitle} description={copy.sysDesc} />
          <SolutionItem
            icon={ExternalLink}
            title={copy.browserTitle}
            description={copy.browserDesc}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Button onClick={onRetry} size="lg" className="h-12 w-full font-semibold">
          {copy.retry}
        </Button>
        <Button
          variant="ghost"
          className="text-muted-foreground text-xs"
          onClick={() => window.location.reload()}
        >
          {copy.reload}
        </Button>
      </div>
    </Card>
  )
}

function SolutionItem({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType
  title: string
  description: string
}) {
  return (
    <div className="border-border bg-muted/30 flex gap-3 rounded-lg border p-3.5">
      <div className="bg-card flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-amber-400">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <div>
        <div className="text-foreground text-sm font-semibold">{title}</div>
        <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">{description}</p>
      </div>
    </div>
  )
}
