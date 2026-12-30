import { describe, it, expect } from 'vitest'
import { summarizeTechnique, toPersistedSession } from './practice-session'
import type { Cents, Hz, NoteTechnique, Ratio01, TimestampMs } from '../technique-types'

describe('practice-session domain', () => {
  const fullTechnique: NoteTechnique = {
    vibrato: {
      present: true,
      rateHz: 5 as Hz,
      widthCents: 20 as Cents,
      regularity: 0.8 as Ratio01,
    },
    pitchStability: {
      settlingStdCents: 5 as Cents,
      globalStdCents: 10 as Cents,
      averageCents: 0 as Cents,
      driftCentsPerSec: 2,
      inTuneRatio: 0.9 as Ratio01,
    },
    attackRelease: {
      attackTimeMs: 100 as TimestampMs,
      pitchScoopCents: 5 as Cents,
      releaseStability: 3 as Cents,
    },
    resonance: {
      suspectedWolf: false,
      rmsBeatingScore: 0.1 as Ratio01,
      pitchChaosScore: 2,
      lowConfRatio: 0.05 as Ratio01,
    },
    rhythm: { onsetErrorMs: 10, durationErrorMs: 20 },
    transition: {
      transitionTimeMs: 50 as TimestampMs,
      glissAmountCents: 10 as Cents,
      landingErrorCents: 5 as Cents,
      correctionCount: 0,
    },
  }

  it('summarizeTechnique should strip non-essential fields', () => {
    const summary = summarizeTechnique(fullTechnique)
    expect(summary).toEqual({
      pitchStability: {
        settlingStdCents: 5,
        globalStdCents: 10,
        inTuneRatio: 0.9,
      },
      resonance: {
        rmsBeatingScore: 0.1,
      },
      attackRelease: {
        attackTimeMs: 100,
      },
      rhythm: {
        onsetErrorMs: 10,
      },
    })
    // @ts-expect-error - testing stripped fields
    expect(summary.vibrato).toBeUndefined()
    // @ts-expect-error - testing stripped fields
    expect(summary.transition).toBeUndefined()
  })

  it('toPersistedSession should map a completed session to a persisted one', () => {
    const session = {
      id: 'test-session',
      startTimeMs: 1000,
      endTimeMs: 2000,
      durationMs: 1000,
      exerciseId: 'ex1',
      exerciseName: 'Ex 1',
      mode: 'practice' as const,
      noteResults: [
        {
          noteIndex: 0,
          targetPitch: 'A4',
          attempts: 1,
          timeToCompleteMs: 500,
          averageCents: 0,
          wasInTune: true,
          technique: fullTechnique,
        },
      ],
      notesAttempted: 1,
      notesCompleted: 1,
      accuracy: 100,
      averageCents: 0,
    }

    const persisted = toPersistedSession(session)
    expect(persisted.noteResults[0].technique).toEqual(summarizeTechnique(fullTechnique))
    // @ts-expect-error - testing stripped fields
    expect(persisted.noteResults[0].technique.vibrato).toBeUndefined()
  })
})
