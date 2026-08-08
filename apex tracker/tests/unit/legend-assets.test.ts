import { describe, expect, it } from 'vitest'
import { getLegendAsset, legendAssets, resolveLegendSlug } from '~/utils/legend-assets'
import { isBattleRoyaleMode } from '~/utils/mode'

describe('legend asset manifest', () => {
  it('contains the 28-legend snapshot', () => {
    expect(Object.keys(legendAssets)).toHaveLength(28)
    expect(getLegendAsset('MadMaggie')?.name).toBe('疯玛吉')
    expect(getLegendAsset('sparrow')?.name).toBe('雀影')
  })

  it('resolves provider aliases and safely rejects unknown names', () => {
    expect(resolveLegendSlug(' MAD MAGGIE ')).toBe('mad-maggie')
    expect(resolveLegendSlug('疯马吉')).toBe('mad-maggie')
    expect(resolveLegendSlug('瘋狂瑪吉')).toBe('mad-maggie')
    expect(resolveLegendSlug('阿尔特')).toBe('alter')
    expect(getLegendAsset('Alter')?.name).toBe('变幻')
    expect(resolveLegendSlug('not-a-real-legend')).toBeNull()
  })
})

describe('map mode normalization', () => {
  it.each(['br', 'battle_royale', 'battle-royale', 'battle royale'])('recognizes %s', (mode) => {
    expect(isBattleRoyaleMode(mode)).toBe(true)
  })

  it('does not classify ranked as battle royale', () => {
    expect(isBattleRoyaleMode('ranked')).toBe(false)
  })
})
