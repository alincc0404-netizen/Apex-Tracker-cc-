/** Public API 契约类型（与 PRD §9 / server 端返回结构一致） */

export interface PublicPlayer {
  slug: string
  displayName: string
  platform: 'PC'
  sourceNote: 'Steam' | 'EA'
  rank: string | null
  rp: number | null
  rpDelta: number | null
  legendKey: string | null
  legendNameZh: string
  legendImage: string | null
  totalKills: number | null
  lastSyncedAt: string | null
  dataStatus: 'normal' | 'delayed' | 'unavailable'
}

export interface PlayersResponse {
  dataFreshness: string
  lastUpdatedAt: string
  players: PublicPlayer[]
}

export interface PlayerDetail extends PublicPlayer {
  rpDelta: number | null
}

export interface PublicChange {
  id: string
  detectedAt: string
  legendKey: string | null
  legendNameZh: string
  legendImage: string | null
  mode: 'Ranked' | 'Unknown'
  killsDelta: number | null
  damage: number | null
  rpDelta: number | null
  isEstimated: true
  qualityFlags: string[]
}

export interface MapRef {
  key: string | null
  nameZh: string
  imageUrl: string | null
}

export interface MapMode {
  mode: string
  modeName: string
  currentMap: MapRef
  currentStartAt: string | null
  currentEndAt: string | null
  nextMap: MapRef
  nextStartAt: string | null
}

export interface CardTemplate {
  id: string
  name: string
  layoutPreset: 'hero-focus' | 'rank-focus' | 'squad-grid'
  aspectRatio: string
  backgroundUrl: string | null
  colors: Record<string, string>
  isDefault: boolean
  status?: string
  sortOrder?: number
}

export interface CardSummary {
  startRp: number | null
  endRp: number | null
  rpDelta: number | null
  legends: { key: string | null; nameZh: string; image: string | null }[]
  totalKills: number | null
  totalDamage: number | null
  changeCount: number
}

export interface CardPreview {
  ok: true
  player: PublicPlayer
  range: {
    start: string
    end: string
    startLabel: string
    endLabel: string
    startDisplay: string
    endDisplay: string
  }
  summary: CardSummary
  timezone: string
}
