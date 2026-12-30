import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useAnalyticsStore } from '../stores/analytics-store'
import { calculateCentsTolerance, getEffectiveCentsTolerance } from '../stores/practice-store'

vi.mock('../stores/analytics-store', () => ({
  useAnalyticsStore: {
    getState: vi.fn(),
  },
}))

describe('calculateCentsTolerance floor and feedback levels', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should not go below 15 cents even with 100 skill', () => {
    vi.mocked(useAnalyticsStore.getState).mockReturnValue({
      progress: { intonationSkill: 100 },
    } as ReturnType<typeof useAnalyticsStore.getState>)

    const tolerance = calculateCentsTolerance()
    expect(tolerance).toBe(15)
  })

  it('should return 35 cents with 0 skill', () => {
    vi.mocked(useAnalyticsStore.getState).mockReturnValue({
      progress: { intonationSkill: 0 },
    } as ReturnType<typeof useAnalyticsStore.getState>)

    const tolerance = calculateCentsTolerance()
    expect(tolerance).toBe(35)
  })

  it('should respect floor for intermediate skill that would go below 15', () => {
    vi.mocked(useAnalyticsStore.getState).mockReturnValue({
      progress: { intonationSkill: 90 },
    } as ReturnType<typeof useAnalyticsStore.getState>)

    const tolerance = calculateCentsTolerance()
    expect(tolerance).toBe(15)
  })

  it('should tighten effective tolerance when advanced feedback level is selected', () => {
    expect(getEffectiveCentsTolerance('advanced', 50)).toBe(10)
    expect(getEffectiveCentsTolerance('intermediate', 0)).toBe(15)
    expect(getEffectiveCentsTolerance('beginner', 0)).toBe(25)
  })
})
