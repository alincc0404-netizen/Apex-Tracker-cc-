import { describe, expect, it } from 'vitest'
import type { CardPreview, CardSummary, PublicPlayer } from '~/types/api'
import { buildCardDisplayModel } from '~/utils/card-display'

const player: PublicPlayer = { slug: 'demo', displayName: 'Demo', platform: 'PC', sourceNote: 'Steam', rank: null, rp: null, rpDelta: null, legendKey: 'mad-maggie', legendNameZh: '疯玛吉', legendImage: null, totalKills: null, lastSyncedAt: null, dataStatus: 'normal' }
const range: CardPreview['range'] = { start: '2026-08-08', end: '2026-08-08', startLabel: '2026-08-08', endLabel: '2026-08-08', startDisplay: '2026-08-08', endDisplay: '2026-08-08' }
const summary: CardSummary = { startRp: null, endRp: null, rpDelta: null, legends: [{ key: 'mad-maggie', nameZh: '疯玛吉', image: null }], totalKills: null, totalDamage: null, changeCount: 1 }

describe('card display model', () => {
  it('uses safe labels and local legend assets for null API values', () => {
    const model = buildCardDisplayModel({ player, range, summary })
    expect(model.rankLabel).toBe('未定级')
    expect(model.rpDeltaLabel).toBe('暂无数据')
    expect(model.totalDamageLabel).toBe('暂无数据')
    expect(model.legends[0]?.image).toContain('/assets/legends/webp/mad-maggie.webp')
  })

  it('keeps field visibility in the shared model', () => {
    const model = buildCardDisplayModel({ player, range, summary, visibility: { damage: false } })
    expect(model.visibility.damage).toBe(false)
    expect(model.visibility.kills).toBe(true)
  })
})
