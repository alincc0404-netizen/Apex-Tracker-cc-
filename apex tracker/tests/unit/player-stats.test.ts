import { describe, expect, it } from 'vitest'
import type { PublicChange } from '~/types/api'
import { calculateRangeStats, groupChangesByDate } from '~/utils/player-stats'
import { ESTIMATE_THRESHOLDS, isMergeSuspected } from '~/utils/record-confidence'

const change = (overrides: Partial<PublicChange> = {}): PublicChange => ({
  id: crypto.randomUUID(), detectedAt: '2026-08-08T08:00:00.000Z', legendKey: 'wraith', legendNameZh: '恶灵', legendImage: null,
  mode: 'Ranked', killsDelta: 2, damage: 900, rpDelta: 30, isEstimated: true, qualityFlags: [], ...overrides
})

describe('player record stats', () => {
  it('keeps incomplete damage as unavailable instead of zero', () => {
    const stats = calculateRangeStats([change(), change({ damage: null })])
    expect(stats.kills).toBe(4)
    expect(stats.damage).toBeNull()
    expect(stats.recordCount).toBe(2)
  })

  it('marks large snapshot deltas as possible merged matches', () => {
    expect(isMergeSuspected(change({ killsDelta: ESTIMATE_THRESHOLDS.maxKillsPerSnapshot + 1 }))).toBe(true)
    expect(isMergeSuspected(change({ damage: ESTIMATE_THRESHOLDS.maxDamagePerSnapshot + 1 }))).toBe(true)
  })

  it('groups records by the display timezone date', () => {
    const groups = groupChangesByDate([
      change({ id: 'a', detectedAt: '2026-08-08T01:00:00.000Z' }),
      change({ id: 'b', detectedAt: '2026-08-08T15:00:00.000Z' }),
      change({ id: 'c', detectedAt: '2026-08-07T15:00:00.000Z' })
    ])
    expect(groups).toHaveLength(2)
    expect(groups[0]?.changes).toHaveLength(2)
  })
})
