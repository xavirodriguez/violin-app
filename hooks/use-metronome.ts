'use client'

import { useEffect, useRef, useMemo } from 'react'
import { audioManager } from '@/lib/infrastructure/audio-manager'
import { MetronomeEngine } from '@/lib/infrastructure/metronome-engine'

export function useMetronome(onBeat?: () => void) {
  const metronomeRef = useRef<MetronomeEngine | undefined>(undefined)
  const onBeatRef = useRef(onBeat)

  useEffect(() => {
    onBeatRef.current = onBeat
  }, [onBeat])

  useEffect(() => {
    metronomeRef.current = new MetronomeEngine(() => {
      onBeatRef.current?.()
    })

    return () => {
      metronomeRef.current?.stop()
      metronomeRef.current = undefined
    }
  }, [])

  const api = useMemo(
    () => ({
      toggle: async (bpm?: number) => {
        if (!audioManager.isActive()) {
          try {
            await audioManager.initialize()
          } catch (e) {
            console.error('[useMetronome] Failed to initialize audio:', e)
            throw e
          }
        }

        await audioManager.resume()

        if (!metronomeRef.current) {
          metronomeRef.current = new MetronomeEngine(() => {
            onBeatRef.current?.()
          })
        }

        if (metronomeRef.current.isActive()) {
          metronomeRef.current.stop()
        } else {
          metronomeRef.current.start(bpm)
        }
      },
      setBpm: (bpm: number) => {
        metronomeRef.current?.setTempo(bpm)
      },
      isActive: () => metronomeRef.current?.isActive() ?? false,
    }),
    [],
  )

  return api
}
