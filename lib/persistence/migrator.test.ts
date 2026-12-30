import { describe, it, expect, beforeEach, vi } from 'vitest'
import { create } from 'zustand'
import { z } from 'zod'
import { createMigrator } from './migrator'
import { validatedPersist } from '@/stores/persistence/validated-persist-middleware'

interface SamplePersistedState {
  schemaVersion: 1
  totalPracticeSessions: number
  intonationSkill: number
}

const SampleSchema = z.object({
  schemaVersion: z.literal(1).default(1),
  totalPracticeSessions: z.number(),
  intonationSkill: z.number(),
})

describe('createMigrator & validatedPersist', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('migrates state sequentially from version 0 to 1', () => {
    const migrate = createMigrator<SamplePersistedState>({
      1: (state) => ({
        ...state,
        schemaVersion: 1,
        intonationSkill: state.intonationSkill ?? 0,
      }),
    })

    const migrated = migrate({ totalPracticeSessions: 5 }, 0)
    expect(migrated).toEqual({
      schemaVersion: 1,
      totalPracticeSessions: 5,
      intonationSkill: 0,
    })
  })

  it('logs validation error and falls back cleanly when localStorage payload is corrupt', async () => {
    const useSampleStore = create<SamplePersistedState>()(
      validatedPersist<SamplePersistedState>(
        SampleSchema,
        () => ({
          schemaVersion: 1,
          totalPracticeSessions: 0,
          intonationSkill: 0,
        }),
        { name: 'test-validated-persist', version: 1 },
      ),
    )

    localStorage.setItem(
      'test-validated-persist',
      JSON.stringify({
        state: { totalPracticeSessions: 'INVALID_TYPE' },
        version: 1,
      }),
    )

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    await useSampleStore.persist.rehydrate()

    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining('[Storage] Failed to decompress/parse test-validated-persist'),
      expect.anything(),
    )
    expect(useSampleStore.getState().totalPracticeSessions).toBe(0)
    consoleSpy.mockRestore()
  })
})
