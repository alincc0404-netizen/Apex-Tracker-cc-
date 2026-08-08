/**
 * M1 Mock 数据：字段严格对齐 Public API 契约（PRD §9）。
 * 所有时间相对「当前」生成，保证倒计时/日期范围始终可用。
 * 伤害缺失用 null（前端显示「暂无数据」），绝不伪造 0。
 */

const NOW = Date.now()
const MIN = 60_000
const HOUR = 3600_000
const DAY = 86400_000
const iso = (ms: number) => new Date(ms).toISOString()

export interface MockLegendRef {
  key: string
  nameZh: string
  image: string
}

const LEGENDS: Record<string, MockLegendRef> = {
  wraith: { key: 'wraith', nameZh: '恶灵', image: '/assets/legends/wraith.png' },
  pathfinder: { key: 'pathfinder', nameZh: '探路者', image: '/assets/legends/pathfinder.png' },
  lifeline: { key: 'lifeline', nameZh: '命脉', image: '/assets/legends/lifeline.png' },
  horizon: { key: 'horizon', nameZh: '地平线', image: '/assets/legends/horizon.png' },
  octane: { key: 'octane', nameZh: '动力小子', image: '/assets/legends/octane.png' },
  valkyrie: { key: 'valkyrie', nameZh: '瓦尔基里', image: '/assets/legends/valkyrie.png' },
  catalyst: { key: 'catalyst', nameZh: '催化剂', image: '/assets/legends/catalyst.png' }
}

export interface MockPlayer {
  slug: string
  displayName: string
  platform: 'PC'
  sourceNote: 'Steam' | 'EA'
  rank: string
  rp: number
  /** 首次记录前的 RP 基线，用于卡片区间起算 */
  rpBaseline: number
  legendKey: string
  totalKills: number
  lastSyncedAt: string
  dataStatus: 'normal' | 'delayed' | 'unavailable'
}

export interface MockChange {
  id: string
  playerSlug: string
  detectedAt: string
  legendKey: string
  killsDelta: number | null
  damage: number | null
  rpDelta: number | null
  /** 该次变化后的 RP（用于卡片区间聚合） */
  rpAfter: number
  mode: 'Ranked' | 'Unknown'
  qualityFlags: string[]
}

export const mockPlayers: MockPlayer[] = [
  {
    slug: 'bing-hong-cha', displayName: '冰红茶', platform: 'PC', sourceNote: 'Steam',
    rank: '白金4', rp: 7234, rpBaseline: 7000, legendKey: 'wraith', totalKills: 8231,
    lastSyncedAt: iso(NOW - 5 * MIN), dataStatus: 'normal'
  },
  {
    slug: 'ao-tie', displayName: '奥铁', platform: 'PC', sourceNote: 'EA',
    rank: '钻石4', rp: 9840, rpBaseline: 9500, legendKey: 'pathfinder', totalKills: 15230,
    lastSyncedAt: iso(NOW - 3 * MIN), dataStatus: 'normal'
  },
  {
    slug: 'xiang-ri-kui', displayName: '向日葵', platform: 'PC', sourceNote: 'Steam',
    rank: '黄金2', rp: 6420, rpBaseline: 6300, legendKey: 'lifeline', totalKills: 4200,
    lastSyncedAt: iso(NOW - 2 * HOUR), dataStatus: 'delayed'
  },
  {
    slug: 'ye-xing-zhe', displayName: '夜行者', platform: 'PC', sourceNote: 'EA',
    rank: '白金1', rp: 7600, rpBaseline: 7550, legendKey: 'octane', totalKills: 11200,
    lastSyncedAt: iso(NOW - 8 * MIN), dataStatus: 'normal'
  },
  {
    slug: 'mo-xia', displayName: '陌夏', platform: 'PC', sourceNote: 'Steam',
    rank: '大师', rp: 14500, rpBaseline: 14300, legendKey: 'horizon', totalKills: 20100,
    lastSyncedAt: iso(NOW - 12 * MIN), dataStatus: 'normal'
  }
]

export const mockChanges: MockChange[] = [
  // 冰红茶
  { id: 'c-bhc-1', playerSlug: 'bing-hong-cha', detectedAt: iso(NOW - 9 * DAY), legendKey: 'wraith', killsDelta: 2, damage: 1100, rpDelta: 48, rpAfter: 7048, mode: 'Ranked', qualityFlags: [] },
  { id: 'c-bhc-2', playerSlug: 'bing-hong-cha', detectedAt: iso(NOW - 6 * DAY), legendKey: 'pathfinder', killsDelta: 4, damage: null, rpDelta: -32, rpAfter: 7016, mode: 'Ranked', qualityFlags: ['damage-unavailable'] },
  { id: 'c-bhc-3', playerSlug: 'bing-hong-cha', detectedAt: iso(NOW - 4 * DAY), legendKey: 'wraith', killsDelta: 1, damage: 900, rpDelta: 64, rpAfter: 7080, mode: 'Ranked', qualityFlags: [] },
  { id: 'c-bhc-4', playerSlug: 'bing-hong-cha', detectedAt: iso(NOW - 2 * DAY), legendKey: 'horizon', killsDelta: 3, damage: 2400, rpDelta: 120, rpAfter: 7200, mode: 'Ranked', qualityFlags: [] },
  { id: 'c-bhc-5', playerSlug: 'bing-hong-cha', detectedAt: iso(NOW - 5 * HOUR), legendKey: 'wraith', killsDelta: 2, damage: 1500, rpDelta: 34, rpAfter: 7234, mode: 'Ranked', qualityFlags: [] },
  // 奥铁
  { id: 'c-at-1', playerSlug: 'ao-tie', detectedAt: iso(NOW - 8 * DAY), legendKey: 'pathfinder', killsDelta: 5, damage: 3200, rpDelta: 96, rpAfter: 9596, mode: 'Ranked', qualityFlags: [] },
  { id: 'c-at-2', playerSlug: 'ao-tie', detectedAt: iso(NOW - 3 * DAY), legendKey: 'valkyrie', killsDelta: 3, damage: 1800, rpDelta: -24, rpAfter: 9572, mode: 'Ranked', qualityFlags: [] },
  { id: 'c-at-3', playerSlug: 'ao-tie', detectedAt: iso(NOW - 1 * DAY), legendKey: 'pathfinder', killsDelta: 7, damage: 4100, rpDelta: 268, rpAfter: 9840, mode: 'Ranked', qualityFlags: [] },
  // 向日葵
  { id: 'c-xrk-1', playerSlug: 'xiang-ri-kui', detectedAt: iso(NOW - 5 * DAY), legendKey: 'lifeline', killsDelta: 1, damage: 800, rpDelta: 40, rpAfter: 6340, mode: 'Ranked', qualityFlags: [] },
  { id: 'c-xrk-2', playerSlug: 'xiang-ri-kui', detectedAt: iso(NOW - 2 * DAY), legendKey: 'lifeline', killsDelta: 2, damage: null, rpDelta: 80, rpAfter: 6420, mode: 'Ranked', qualityFlags: ['damage-unavailable'] },
  // 夜行者
  { id: 'c-yxz-1', playerSlug: 'ye-xing-zhe', detectedAt: iso(NOW - 4 * DAY), legendKey: 'octane', killsDelta: 3, damage: 2100, rpDelta: 50, rpAfter: 7600, mode: 'Ranked', qualityFlags: [] },
  // 陌夏
  { id: 'c-mx-1', playerSlug: 'mo-xia', detectedAt: iso(NOW - 7 * DAY), legendKey: 'horizon', killsDelta: 6, damage: 3900, rpDelta: 180, rpAfter: 14480, mode: 'Ranked', qualityFlags: [] },
  { id: 'c-mx-2', playerSlug: 'mo-xia', detectedAt: iso(NOW - 10 * HOUR), legendKey: 'catalyst', killsDelta: 1, damage: null, rpDelta: 20, rpAfter: 14500, mode: 'Ranked', qualityFlags: ['damage-unavailable'] }
]

interface MockMapRef {
  key: string
  nameZh: string
  imageUrl: string | null
}

const MAPS: Record<string, MockMapRef> = {
  'kings-canyon': { key: 'kings-canyon', nameZh: '诸王峡谷', imageUrl: '/assets/maps/kings-canyon.png' },
  'worlds-edge': { key: 'worlds-edge', nameZh: '世界尽头', imageUrl: '/assets/maps/worlds-edge.png' },
  olympus: { key: 'olympus', nameZh: '奥林匹斯', imageUrl: '/assets/maps/olympus.png' },
  'storm-point': { key: 'storm-point', nameZh: '风暴点', imageUrl: '/assets/maps/storm-point.png' },
  'broken-moon': { key: 'broken-moon', nameZh: '破碎月亮', imageUrl: '/assets/maps/broken-moon.png' },
  'e-district': { key: 'e-district', nameZh: '电力区', imageUrl: null }
}

export interface MockMapMode {
  mode: 'br' | 'ranked' | 'ltm' | 'wildcard' | string
  modeName: string
  currentMap: MockMapRef
  currentStartAt: string
  currentEndAt: string
  nextMap: MockMapRef
  nextStartAt: string
}

export const mockMapRotations: MockMapMode[] = [
  {
    mode: 'br', modeName: '大逃杀',
    currentMap: MAPS['kings-canyon'], currentStartAt: iso(NOW - 3 * HOUR), currentEndAt: iso(NOW + 2 * HOUR),
    nextMap: MAPS['worlds-edge'], nextStartAt: iso(NOW + 2 * HOUR)
  },
  {
    mode: 'ranked', modeName: '排位赛',
    currentMap: MAPS['storm-point'], currentStartAt: iso(NOW - 4 * HOUR), currentEndAt: iso(NOW + 4 * HOUR),
    nextMap: MAPS.olympus, nextStartAt: iso(NOW + 4 * HOUR)
  },
  {
    mode: 'ltm', modeName: '限时模式',
    currentMap: MAPS.olympus, currentStartAt: iso(NOW - 2 * HOUR), currentEndAt: iso(NOW + 5 * HOUR),
    nextMap: MAPS['kings-canyon'], nextStartAt: iso(NOW + 5 * HOUR)
  },
  {
    mode: 'wildcard', modeName: '混合模式',
    currentMap: MAPS['broken-moon'], currentStartAt: iso(NOW - 6 * HOUR), currentEndAt: iso(NOW + 1 * HOUR),
    nextMap: MAPS['e-district'], nextStartAt: iso(NOW + 1 * HOUR)
  }
]

export const mockTemplates = [
  {
    id: 'hero-focus', name: '英雄聚焦', layoutPreset: 'hero-focus', aspectRatio: '4:5',
    backgroundUrl: null, colors: { primaryText: '#F3F6F8', secondaryText: '#929DA8', accent: '#E3483E' },
    status: 'enabled', sortOrder: 1, isDefault: true
  },
  {
    id: 'rank-focus', name: '排位聚焦', layoutPreset: 'rank-focus', aspectRatio: '4:5',
    backgroundUrl: null, colors: { primaryText: '#F3F6F8', secondaryText: '#929DA8', accent: '#FF9D42' },
    status: 'enabled', sortOrder: 2, isDefault: false
  },
  {
    id: 'squad-grid', name: '阵容网格', layoutPreset: 'squad-grid', aspectRatio: '9:16',
    backgroundUrl: null, colors: { primaryText: '#F3F6F8', secondaryText: '#929DA8', accent: '#E3483E' },
    status: 'enabled', sortOrder: 3, isDefault: false
  }
]

export function legendRef(key: string): MockLegendRef {
  return LEGENDS[key] ?? { key, nameZh: '未知英雄', image: '' }
}
