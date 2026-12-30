import { describe, it, expect } from 'vitest'
import { DAY_MS, updateStreak, type StreakProgressTarget } from './streak-calculator'

describe('streak-calculator · updateStreak', () => {
  it('increments streak from 1 to 2 when user practiced once yesterday and practices today', () => {
    const now = new Date(2026, 11, 29, 12, 0, 0).getTime()
    const yesterday = now - DAY_MS
    const progress: StreakProgressTarget = { currentStreak: 1, longestStreak: 1 }

    updateStreak(progress, [{ endTimeMs: yesterday }], now)

    expect(progress.currentStreak).toBe(2)
    expect(progress.longestStreak).toBe(2)
  })

  it('preserves multi-day streak without double-incrementing on a second session today', () => {
    const now = new Date(2026, 11, 29, 15, 0, 0).getTime()
    const earlierToday = new Date(2026, 11, 29, 10, 0, 0).getTime()
    const yesterday = now - DAY_MS
    const progress: StreakProgressTarget = { currentStreak: 4, longestStreak: 4 }

    updateStreak(progress, [{ endTimeMs: earlierToday }, { endTimeMs: yesterday }], now)

    expect(progress.currentStreak).toBe(4)
    expect(progress.longestStreak).toBe(4)
  })
})
