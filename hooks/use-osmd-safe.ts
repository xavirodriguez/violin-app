/**
 * useOSMDSafe
 * A custom React hook for safely initializing and managing OpenSheetMusicDisplay (OSMD) instances.
 */

'use client'

import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { OpenSheetMusicDisplay, IOSMDOptions } from 'opensheetmusicdisplay'
import { ScoreViewPort } from '@/lib/ports/score-view.port'

/**
 * Hook for safely managing OpenSheetMusicDisplay (OSMD) instances in a React lifecycle.
 */
export function useOSMDSafe(
  musicXML: string,
  options?: IOSMDOptions,
): {
  isReady: boolean
  error: string | undefined
  containerRef: import('react').RefObject<HTMLDivElement | null>
  resetCursor: () => void
  advanceCursor: () => void
  highlightCurrentNote: () => void
  highlightRange: (startIndex: number, endIndex: number) => void
  applyHeatmap: (precisionMap: Record<number, number>) => void
  setZoom: (zoom: number) => void
  onNoteClick: (
    handler: (data: { noteIndex: number; event: MouseEvent }) => void,
  ) => (() => void) | undefined
  scoreView: ScoreViewPort
} {
  const [isReady, setIsReady] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  const containerRef = useRef<HTMLDivElement>(null)
  const osmdRef = useRef<OpenSheetMusicDisplay | undefined>(undefined)
  const loadTokenRef = useRef(0)
  const serializedOptions = JSON.stringify(options)
  const stableOptions = useMemo<IOSMDOptions | undefined>(
    () => (serializedOptions ? (JSON.parse(serializedOptions) as IOSMDOptions) : undefined),
    [serializedOptions],
  )

  useEffect(() => {
    let isMounted = true
    const token = ++loadTokenRef.current

    async function initializeOSMD() {
      if (!containerRef.current || !musicXML) {
        setIsReady(false)
        return
      }

      setIsReady(false)

      try {
        const osmd = new OpenSheetMusicDisplay(containerRef.current, {
          autoResize: true,
          backend: 'svg',
          drawTitle: false,
          followCursor: true,
          disableCursor: false,
          ...stableOptions,
        })

        await osmd.load(musicXML)

        if (token !== loadTokenRef.current || !isMounted) {
          osmd.clear()
          return
        }

        finishOSMDInitialization(osmd)
      } catch (err) {
        handleOSMDError(err, isMounted, token)
      }
    }

    function finishOSMDInitialization(osmd: OpenSheetMusicDisplay) {
      osmd.render()
      osmd.cursor?.show()

      if (osmdRef.current) osmdRef.current.clear()
      osmdRef.current = osmd
      setIsReady(true)
      setError(undefined)
    }

    function handleOSMDError(err: unknown, isMounted: boolean, token: number) {
      console.error('[OSMD] Error loading or rendering sheet music:', err)
      if (isMounted && token === loadTokenRef.current) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred.')
        setIsReady(false)
      }
    }

    setIsReady(false)
    initializeOSMD()

    return () => {
      isMounted = false
    }
  }, [musicXML, stableOptions])

  useEffect(() => {
    return () => {
      osmdRef.current?.clear()
    }
  }, [])

  const resetCursor = useCallback(() => {
    const osmd = osmdRef.current
    if (isReady && osmd && osmd.cursor) {
      osmd.cursor.reset()
      osmd.cursor.show()
    }
  }, [isReady])

  const advanceCursor = useCallback(() => {
    const osmd = osmdRef.current
    if (isReady && osmd && osmd.cursor) {
      osmd.cursor.next()
    }
  }, [isReady])

  const onNoteClick = useCallback(
    (handler: (data: { noteIndex: number; event: MouseEvent }) => void) => {
      const osmd = osmdRef.current
      if (!isReady || !osmd || !containerRef.current) return undefined

      const container = containerRef.current

      const handleClick = (event: MouseEvent) => {
        const target = event.target as SVGElement
        const gNoteElement = target.closest('.vf-stavenote, .vf-note')
        if (!gNoteElement) return

        const foundIndex = findNoteIndexFromElement(osmd, gNoteElement)
        if (foundIndex !== -1 && handler) {
          handler({ noteIndex: foundIndex, event })
        }
      }

      container.addEventListener('click', handleClick)
      return () => container.removeEventListener('click', handleClick)
    },
    [isReady],
  )

  const applyHeatmap = useCallback(
    (precisionMap: Record<number, number>) => {
      const osmd = osmdRef.current
      if (!isReady || !osmd || !containerRef.current) return

      iterateGraphicalNotes(osmd, (gNote, noteCounter) => {
        const precision = precisionMap[noteCounter]
        if (precision === undefined) return

        const colorClass =
          precision < 0.7 ? 'heatmap-low' : precision < 0.85 ? 'heatmap-med' : 'heatmap-high'

        const el = (gNote as { getSVGGElement?: () => SVGElement | undefined }).getSVGGElement?.()
        if (el) {
          el.classList.remove('heatmap-low', 'heatmap-med', 'heatmap-high')
          el.classList.add(colorClass)
        }
      })
    },
    [isReady],
  )

  const setZoom = useCallback(
    (zoom: number) => {
      const osmd = osmdRef.current
      if (!isReady || !osmd) return

      osmd.Zoom = zoom
      osmd.render()
      osmd.cursor?.show()
    },
    [isReady],
  )

  const highlightCurrentNote = useCallback(() => {
    const osmd = osmdRef.current
    if (!isReady || !osmd || !osmd.cursor || !containerRef.current) return

    const highlighted = containerRef.current.querySelectorAll('.note-current')
    highlighted.forEach((el) => el.classList.remove('note-current'))

    const gNotes = osmd.cursor.GNotesUnderCursor()
    if (gNotes) {
      gNotes.forEach((gn) => {
        ;(gn as { getSVGGElement?: () => SVGElement | undefined })
          .getSVGGElement?.()
          ?.classList.add('note-current')
      })
    }
  }, [isReady])

  const highlightRange = useCallback(
    (startIndex: number, endIndex: number) => {
      const osmd = osmdRef.current
      if (!isReady || !osmd || !containerRef.current) return

      const highlighted = containerRef.current.querySelectorAll('.note-loop-range')
      highlighted.forEach((el) => el.classList.remove('note-loop-range'))

      iterateGraphicalNotes(osmd, (gNote, noteCounter) => {
        if (noteCounter >= startIndex && noteCounter <= endIndex) {
          ;(gNote as { getSVGGElement?: () => SVGElement | undefined })
            .getSVGGElement?.()
            ?.classList.add('note-loop-range')
        }
      })
    },
    [isReady],
  )

  const scoreView = useMemo<ScoreViewPort>(
    () => ({
      isReady,
      sync: (noteIndex: number) => {
        const osmd = osmdRef.current
        if (!isReady || !osmd || !osmd.cursor || noteIndex < 0) return

        try {
          osmd.cursor.reset()
          for (let i = 0; i < noteIndex; i++) {
            if (!osmd.cursor) break
            osmd.cursor.next()
          }
        } catch (e) {
          console.warn('[OSMD] Cursor sync failed:', e)
          return
        }

        const prefersReducedMotion =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches

        const cursorElement = containerRef.current?.querySelector('.osmd-cursor')
        // Scroll only the score's own scroll container (never the page or app shell).
        if (cursorElement) {
          scrollElementIntoNearestScroller(cursorElement, prefersReducedMotion ? 'auto' : 'smooth')
        }

        highlightCurrentNote()
      },
      reset: resetCursor,
      getCursorPosition: () => {
        const osmd = osmdRef.current
        if (!isReady || !osmd || !containerRef.current) return undefined

        const containerRect = containerRef.current.getBoundingClientRect()
        const cursorElement = containerRef.current.querySelector('.osmd-cursor')
        if (cursorElement) {
          const rect = cursorElement.getBoundingClientRect()
          return {
            x: rect.left - containerRect.left,
            y: rect.top - containerRect.top,
          }
        }
        return undefined
      },
    }),
    [isReady, resetCursor, highlightCurrentNote],
  )

  return {
    isReady,
    error,
    containerRef,
    resetCursor,
    advanceCursor,
    highlightCurrentNote,
    highlightRange,
    applyHeatmap,
    setZoom,
    onNoteClick,
    scoreView,
  }
}

/**
 * Brings an element into view by scrolling only its nearest scrollable ancestor.
 * Unlike `Element.scrollIntoView`, this never scrolls the document or any outer layout.
 */
function scrollElementIntoNearestScroller(element: Element, behavior: ScrollBehavior): void {
  let node = element.parentElement
  while (node && node !== document.body) {
    const overflowY = window.getComputedStyle(node).overflowY
    if (overflowY === 'auto' || overflowY === 'scroll') {
      break
    }
    node = node.parentElement
  }
  if (!node || node === document.body) return

  const scroller = node
  const scrollerRect = scroller.getBoundingClientRect()
  const elementRect = element.getBoundingClientRect()
  const margin = 32
  const isVisible =
    elementRect.top >= scrollerRect.top + margin &&
    elementRect.bottom <= scrollerRect.bottom - margin

  if (isVisible) return

  const targetTop =
    scroller.scrollTop +
    (elementRect.top - scrollerRect.top) -
    (scrollerRect.height - elementRect.height) / 2

  scroller.scrollTo({ top: Math.max(0, targetTop), behavior })
}

interface StaffEntry {
  graphicalNotes: unknown[]
}
interface Measure {
  staffEntries: StaffEntry[]
}
interface GraphicalSheet {
  MeasureList: Measure[][]
}

/**
 * Iterates through all graphical notes in the OSMD instance.
 */
function iterateGraphicalNotes(
  osmd: OpenSheetMusicDisplay,
  callback: (gNote: unknown, noteCounter: number) => void,
): void {
  let noteCounter = 0
  try {
    const graphicSheet = (osmd as unknown as { GraphicSheet: GraphicalSheet }).GraphicSheet
    if (!graphicSheet || !graphicSheet.MeasureList) return

    processMeasureList(graphicSheet.MeasureList, (staffEntry) => {
      if (staffEntry.graphicalNotes) {
        staffEntry.graphicalNotes.forEach((gNote) => {
          callback(gNote, noteCounter)
        })
      }
      noteCounter++
    })
  } catch (e) {
    console.error('[OSMD] Error iterating graphical notes:', e)
  }
}

function processMeasureList(
  measureList: Measure[][],
  callback: (staffEntry: StaffEntry) => void,
): void {
  measureList.forEach((measures) => {
    measures.forEach((measure) => {
      measure?.staffEntries?.forEach((entry) => {
        callback(entry)
      })
    })
  })
}

/**
 * Finds the index of a note given its SVG element.
 */
function findNoteIndexFromElement(osmd: OpenSheetMusicDisplay, targetElement: Element): number {
  let foundIndex = -1
  iterateGraphicalNotes(osmd, (gNote, noteCounter) => {
    if (
      foundIndex === -1 &&
      gNote &&
      typeof (gNote as { getSVGGElement?: () => SVGElement | undefined }).getSVGGElement ===
        'function' &&
      (gNote as { getSVGGElement?: () => SVGElement | undefined }).getSVGGElement?.() ===
        targetElement
    ) {
      foundIndex = noteCounter
    }
  })
  return foundIndex
}
