'use client'

import React, { useEffect, useState } from 'react'
import { ArrowUp, ArrowDown, AlertCircle, Check } from 'lucide-react'
import { ScoreViewPort } from '@/lib/ports/score-view.port'

export type LivePitchHintStatus = 'idle' | 'in-tune' | 'flat' | 'sharp' | 'wrong'

export interface Annotation {
  fingerNumber?: 0 | 1 | 2 | 3 | 4
  bowDirection?: 'up' | 'down'
  warningFlag?: boolean
}

interface SheetMusicAnnotationsProps {
  annotations: Record<number, Annotation>
  currentNoteIndex: number
  scoreView: ScoreViewPort
  containerRef: React.RefObject<HTMLDivElement | null>
  livePitchStatus?: LivePitchHintStatus
  centsOff?: number
}

/**
 * Overlay component that renders pedagogical annotations directly over the sheet music staff
 * using GPU-composited `transform: translate3d(...)` positioning.
 */
export function SheetMusicAnnotations({
  annotations,
  currentNoteIndex,
  scoreView,
  containerRef,
  livePitchStatus = 'idle',
  centsOff,
}: SheetMusicAnnotationsProps) {
  const [coords, setCoords] = useState<Record<number, { x: number; y: number }>>({})

  useEffect(() => {
    if (!scoreView.isReady || !containerRef.current) return

    let rafId = 0
    const updateCoords = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        const pos = scoreView.getCursorPosition()
        if (pos) {
          setCoords((prev) => ({
            ...prev,
            [currentNoteIndex]: pos,
          }))
        }
      })
    }

    const timeout = setTimeout(updateCoords, 100)
    window.addEventListener('resize', updateCoords)

    return () => {
      clearTimeout(timeout)
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', updateCoords)
    }
  }, [scoreView, currentNoteIndex, containerRef])

  const activePos = coords[currentNoteIndex]

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {activePos && livePitchStatus !== 'idle' && (
        <LivePitchNoteBadge
          x={activePos.x}
          y={activePos.y}
          status={livePitchStatus}
          centsOff={centsOff}
        />
      )}

      {Object.entries(annotations).map(([indexStr, annotation]) => {
        const index = parseInt(indexStr, 10)
        const pos = coords[index]
        if (!pos) return <React.Fragment key={indexStr} />

        return (
          <div
            key={index}
            className="absolute top-0 left-0 transition-[transform,opacity] duration-200 motion-reduce:transition-none"
            style={{ transform: `translate3d(${pos.x}px, ${pos.y - 40}px, 0)` }}
          >
            <div className="bg-background/80 border-primary/20 flex scale-90 flex-col items-center gap-1 rounded border p-1 shadow-sm backdrop-blur-sm">
              {annotation.fingerNumber !== undefined && (
                <span className="text-primary bg-primary/10 flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold tabular-nums">
                  {annotation.fingerNumber}
                </span>
              )}
              {annotation.bowDirection === 'up' && (
                <ArrowUp className="h-4 w-4 text-blue-400" aria-hidden="true" />
              )}
              {annotation.bowDirection === 'down' && (
                <ArrowDown className="h-4 w-4 text-blue-400" aria-hidden="true" />
              )}
              {annotation.warningFlag && (
                <AlertCircle className="text-destructive h-4 w-4" aria-hidden="true" />
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function LivePitchNoteBadge({
  x,
  y,
  status,
  centsOff,
}: {
  x: number
  y: number
  status: Exclude<LivePitchHintStatus, 'idle'>
  centsOff?: number
}) {
  const isClose = centsOff !== undefined && Math.abs(centsOff) < 25
  const colorClass =
    status === 'in-tune'
      ? 'bg-green-500 text-black'
      : status === 'wrong'
        ? 'bg-red-500 text-white'
        : isClose
          ? 'bg-amber-400 text-black'
          : 'bg-red-500 text-white'

  return (
    <div
      data-testid="live-pitch-note-badge"
      className="absolute top-0 left-0 z-20 transition-[transform,opacity] duration-150 motion-reduce:transition-none"
      style={{ transform: `translate3d(${x - 14}px, ${Math.max(4, y - 48)}px, 0)` }}
    >
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-full font-bold shadow-lg ${colorClass}`}
      >
        {status === 'in-tune' && <Check className="h-5 w-5 stroke-[3]" aria-hidden="true" />}
        {status === 'flat' && <ArrowUp className="h-5 w-5 stroke-[3]" aria-hidden="true" />}
        {status === 'sharp' && <ArrowDown className="h-5 w-5 stroke-[3]" aria-hidden="true" />}
        {status === 'wrong' && <AlertCircle className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />}
      </div>
    </div>
  )
}
