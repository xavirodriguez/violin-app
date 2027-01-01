/**
 * ViolinFingerboard
 * A responsive visual representation of a violin fingerboard using HTML5 Canvas.
 * Provides real-time feedback on finger placement for both target and detected notes.
 */

'use client'

import { useEffect, useRef } from 'react'
import { MusicalNote, assertValidNoteName } from '@/lib/practice-core'
import { usePreferencesStore } from '@/stores/preferences-store'
import { useTranslation } from '@/lib/i18n'
import { clamp } from '@/lib/ui-utils'
import { logger } from '@/lib/observability/logger'

type Finger = 0 | 1 | 2 | 3 | 4

interface FingerPosition {
  string: 'G' | 'D' | 'A' | 'E'
  finger: Finger
  fretDistance: number
}

const CANVAS_WIDTH = 400
const CANVAS_HEIGHT = 240

const STRINGS = [
  { name: 'E', openPitch: 'E5', color: '#E8DCC8' },
  { name: 'A', openPitch: 'A4', color: '#D4B896' },
  { name: 'D', openPitch: 'D4', color: '#C8A882' },
  { name: 'G', openPitch: 'G3', color: '#B89870' },
] as const

const FINGER_POSITIONS: Record<string, FingerPosition> = {
  G3: { string: 'G', finger: 0, fretDistance: 0 },
  'G#3': { string: 'G', finger: 1, fretDistance: 24 },
  A3: { string: 'G', finger: 1, fretDistance: 50 },
  'A#3': { string: 'G', finger: 2, fretDistance: 74 },
  B3: { string: 'G', finger: 2, fretDistance: 100 },
  C4: { string: 'G', finger: 3, fretDistance: 132 },
  'C#4': { string: 'G', finger: 4, fretDistance: 164 },
  D4: { string: 'D', finger: 0, fretDistance: 0 },
  'D#4': { string: 'D', finger: 1, fretDistance: 24 },
  E4: { string: 'D', finger: 1, fretDistance: 50 },
  F4: { string: 'D', finger: 2, fretDistance: 74 },
  'F#4': { string: 'D', finger: 2, fretDistance: 96 },
  G4: { string: 'D', finger: 3, fretDistance: 132 },
  'G#4': { string: 'D', finger: 4, fretDistance: 164 },
  A4: { string: 'A', finger: 0, fretDistance: 0 },
  'A#4': { string: 'A', finger: 1, fretDistance: 24 },
  B4: { string: 'A', finger: 1, fretDistance: 50 },
  C5: { string: 'A', finger: 2, fretDistance: 74 },
  'C#5': { string: 'A', finger: 2, fretDistance: 96 },
  D5: { string: 'A', finger: 3, fretDistance: 132 },
  'D#5': { string: 'A', finger: 4, fretDistance: 164 },
  E5: { string: 'E', finger: 0, fretDistance: 0 },
  F5: { string: 'E', finger: 1, fretDistance: 24 },
  'F#5': { string: 'E', finger: 1, fretDistance: 50 },
  G5: { string: 'E', finger: 2, fretDistance: 74 },
  'G#5': { string: 'E', finger: 2, fretDistance: 96 },
  A5: { string: 'E', finger: 3, fretDistance: 132 },
}

export interface ViolinFingerboardProps {
  targetNote: string | undefined
  detectedPitchName: string | undefined
  centsDeviation: number | undefined
  centsTolerance?: number
  isInTune?: boolean
}

export function ViolinFingerboard({
  targetNote,
  detectedPitchName,
  centsDeviation,
  centsTolerance = 25,
  isInTune,
}: ViolinFingerboardProps) {
  const baseCanvasRef = useRef<HTMLCanvasElement>(null)
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null)
  const language = usePreferencesStore((s) => s.language)
  const copy = useTranslation(language).practice

  useEffect(() => {
    const canvas = baseCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    drawFingerboard(ctx, canvas.width, canvas.height)
  }, [])

  useEffect(() => {
    const canvas = overlayCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    handleTargetDrawing(ctx, targetNote, canvas.width, canvas.height)
    handleDetectedDrawing(
      ctx,
      detectedPitchName,
      centsDeviation,
      centsTolerance,
      isInTune,
      canvas.width,
      canvas.height,
    )
  }, [targetNote, detectedPitchName, centsDeviation, centsTolerance, isInTune])

  const descriptionParts: string[] = [copy.fingerboardLabel]
  if (targetNote) descriptionParts.push(`${copy.targetLabel}: ${targetNote}`)
  if (detectedPitchName) descriptionParts.push(`${copy.detectedLabel}: ${detectedPitchName}`)

  return (
    <div className="flex w-full flex-col items-center gap-1.5">
      <div
        role="img"
        aria-label={descriptionParts.join(' · ')}
        className="border-border bg-muted/20 split:w-[min(100%,380px,calc(32dvh*5/3))] relative aspect-[5/3] w-[min(100%,380px,calc(23dvh*5/3))] overflow-hidden rounded-xl border shadow-inner"
      >
        <canvas
          ref={baseCanvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        />
        <canvas
          ref={overlayCanvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        />
      </div>
      <p className="text-muted-foreground hidden text-center text-[11px] [@media(min-height:700px)]:block">
        {copy.fingerboardLegend}
      </p>
    </div>
  )
}

function handleTargetDrawing(
  ctx: CanvasRenderingContext2D,
  targetNote: string | undefined,
  width: number,
  height: number,
) {
  if (!targetNote) return
  try {
    assertValidNoteName(targetNote)
    const normalizedTarget = MusicalNote.fromName(targetNote)
    const targetPosition = FINGER_POSITIONS[normalizedTarget.nameWithOctave]
    if (targetPosition) {
      drawTargetPosition(ctx, targetPosition, width, height)
    }
  } catch (error) {
    logger.debug(`[ViolinFingerboard] Target note not found or invalid: ${targetNote}`, { error })
  }
}

function handleDetectedDrawing(
  ctx: CanvasRenderingContext2D,
  detectedPitchName: string | undefined,
  centsDeviation: number | undefined,
  centsTolerance: number,
  isInTune: boolean | undefined,
  width: number,
  height: number,
) {
  if (!detectedPitchName) return
  try {
    assertValidNoteName(detectedPitchName)
    const normalizedDetected = MusicalNote.fromName(detectedPitchName)
    const detectedPosition = FINGER_POSITIONS[normalizedDetected.nameWithOctave]

    if (detectedPosition) {
      const isNoteInTune =
        isInTune ?? (centsDeviation !== undefined && Math.abs(centsDeviation) < centsTolerance)
      drawDetectedPosition(ctx, detectedPosition, centsDeviation || 0, isNoteInTune, width, height)
    }
  } catch (error) {
    logger.debug(`[ViolinFingerboard] Detected note not found or invalid: ${detectedPitchName}`, {
      error,
    })
  }
}

function drawFingerboard(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const nutX = 56
  const bridgeX = width - 28
  const topY = 30
  const bottomY = height - 30
  const stringSpacing = (bottomY - topY) / (STRINGS.length - 1)

  // Fingerboard wood
  ctx.fillStyle = '#241811'
  ctx.fillRect(nutX, topY - 14, bridgeX - nutX, bottomY - topY + 28)

  // Subtle first-position guide lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.lineWidth = 1
  for (const offset of [50, 100, 132]) {
    const x = nutX + offset
    ctx.beginPath()
    ctx.moveTo(x, topY - 14)
    ctx.lineTo(x, bottomY + 14)
    ctx.stroke()
  }

  // Strings and labels
  STRINGS.forEach((string, index) => {
    const y = topY + index * stringSpacing
    ctx.strokeStyle = string.color
    ctx.lineWidth = 1.2 + (3 - index) * 0.6
    ctx.beginPath()
    ctx.moveTo(nutX, y)
    ctx.lineTo(bridgeX, y)
    ctx.stroke()

    ctx.fillStyle = '#D4D4D8'
    ctx.font = 'bold 14px ui-monospace, SFMono-Regular, monospace'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(string.name, nutX - 16, y)
  })

  // Nut (ivory/bone bar)
  ctx.fillStyle = '#F5F5DC'
  ctx.fillRect(nutX - 6, topY - 14, 6, bottomY - topY + 28)
}

function drawTargetPosition(
  ctx: CanvasRenderingContext2D,
  position: FingerPosition,
  _width: number,
  height: number,
) {
  const nutX = 56
  const topY = 30
  const bottomY = height - 30
  const stringIndex = STRINGS.findIndex((s) => s.name === position.string)
  const stringSpacing = (bottomY - topY) / (STRINGS.length - 1)
  const y = topY + stringIndex * stringSpacing
  const x = nutX + position.fretDistance

  ctx.fillStyle = '#3B82F6'
  ctx.strokeStyle = '#93C5FD'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(x, y, 14, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 13px ui-sans-serif, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(position.finger === 0 ? '0' : position.finger.toString(), x, y + 0.5)
}

function drawDetectedPosition(
  ctx: CanvasRenderingContext2D,
  position: FingerPosition,
  centsDeviation: number,
  isInTune: boolean,
  width: number,
  height: number,
) {
  const nutX = 56
  const bridgeX = width - 28
  const topY = 30
  const bottomY = height - 30
  const maxOffsetPx = (bridgeX - nutX) / 12

  const stringIndex = STRINGS.findIndex((s) => s.name === position.string)
  const stringSpacing = (bottomY - topY) / (STRINGS.length - 1)
  const y = topY + stringIndex * stringSpacing
  const baseX = nutX + position.fretDistance

  const xOffset = clamp({ value: centsDeviation * 0.3, min: -maxOffsetPx, max: maxOffsetPx })
  const finalX = clamp({ value: baseX + xOffset, min: nutX + 12, max: bridgeX - 12 })

  ctx.fillStyle = isInTune ? '#4ADE80' : '#F87171'
  ctx.strokeStyle = isInTune ? '#166534' : '#991B1B'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(finalX, y, 10, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
}
