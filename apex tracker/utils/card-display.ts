import type { CardPreview, CardSummary, CardTemplate, PublicPlayer } from '~/types/api'
import { getLegendAsset } from '~/utils/legend-assets'

export interface CardFieldVisibility {
  rank: boolean
  legends: boolean
  kills: boolean
  damage: boolean
}

export const defaultCardVisibility: CardFieldVisibility = {
  rank: true,
  legends: true,
  kills: true,
  damage: true
}

export interface CardDisplayLegend {
  key: string | null
  nameZh: string
  image: string
}

export interface CardDisplayModel {
  playerName: string
  rankLabel: string
  rangeLabel: string
  rpDeltaLabel: string
  currentRpLabel: string
  totalKillsLabel: string
  totalDamageLabel: string
  changeCountLabel: string
  legends: CardDisplayLegend[]
  visibility: CardFieldVisibility
}

interface CardDisplayInput {
  player: PublicPlayer
  range: CardPreview['range']
  summary: CardSummary
  template?: CardTemplate
  visibility?: Partial<CardFieldVisibility>
}

const formatNumber = (value: number | null) => value == null ? '暂无数据' : value.toLocaleString('en-US')
const formatRpDelta = (value: number | null) => value == null ? '暂无数据' : value > 0 ? `+${value}` : String(value)

export function buildCardDisplayModel(input: CardDisplayInput): CardDisplayModel {
  const visibility = { ...defaultCardVisibility, ...input.visibility }
  return {
    playerName: input.player.displayName,
    rankLabel: input.player.rank ?? '未定级',
    rangeLabel: input.range.startLabel === input.range.endLabel ? input.range.startLabel : `${input.range.startLabel} ~ ${input.range.endLabel}`,
    rpDeltaLabel: formatRpDelta(input.summary.rpDelta),
    currentRpLabel: formatNumber(input.player.rp),
    totalKillsLabel: formatNumber(input.summary.totalKills),
    totalDamageLabel: formatNumber(input.summary.totalDamage),
    changeCountLabel: String(input.summary.changeCount),
    legends: input.summary.legends.map((legend) => {
      const asset = getLegendAsset(legend.key ?? legend.nameZh)
      return {
        key: legend.key,
        nameZh: legend.nameZh,
        image: asset?.image ?? legend.image ?? '/assets/legends/legend-placeholder.webp'
      }
    }),
    visibility
  }
}
