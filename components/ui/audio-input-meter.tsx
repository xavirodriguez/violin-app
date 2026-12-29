'use client'

import { useEffect, useState, useRef } from 'react'
import { cn } from '@/lib/utils'

interface AudioInputMeterProps {
  analyser?: AnalyserNode
  className?: string
  label?: string
}

/**
 * A real-time visual meter for audio input level using GPU `scaleX` transforms.
 */
export function AudioInputMeter({ analyser, className, label }: AudioInputMeterProps) {
  const [level, setLevel] = useState(0)
  const animationFrameRef = useRef<number>(undefined)

  useEffect(() => {
    if (!analyser) {
      setLevel(0)
      return
    }

    const dataArray = new Float32Array(analyser.fftSize)

    const updateMeter = () => {
      analyser.getFloatTimeDomainData(dataArray)

      let sum = 0
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i] * dataArray[i]
      }
      const rms = Math.sqrt(sum / dataArray.length)
      const normalizedLevel = Math.min(100, Math.max(0, (Math.log10(rms + 1e-12) + 6) * 20))

      setLevel(normalizedLevel)
      animationFrameRef.current = requestAnimationFrame(updateMeter)
    }

    updateMeter()

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [analyser])

  const getColor = (val: number) => {
    if (val < 20) return 'bg-muted-foreground/40'
    if (val < 80) return 'bg-green-500'
    return 'bg-amber-400'
  }

  return (
    <div className={cn('flex w-full flex-col gap-1', className)}>
      {label && (
        <div className="text-muted-foreground text-[10px] font-bold tracking-wider uppercase">
          {label}
        </div>
      )}
      <div
        role="meter"
        aria-label={label ?? 'Audio input level'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(level)}
        className="bg-muted relative h-2 w-full overflow-hidden rounded-full"
      >
        <div
          className={cn(
            'h-full w-full origin-left transition-transform duration-75 ease-out motion-reduce:transition-none',
            getColor(level),
          )}
          style={{ transform: `scaleX(${level / 100})` }}
        />
        <div
          className="bg-foreground/30 absolute top-0 bottom-0 left-[40%] w-0.5"
          aria-hidden="true"
        />
      </div>
    </div>
  )
}
