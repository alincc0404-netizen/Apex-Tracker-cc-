import type { PublicChange } from '~/types/api'
import { formatDate, SITE_TZ } from '~/utils/format'
import { isMergeSuspected } from '~/utils/record-confidence'

export interface RangeStats {
  rpDelta: number | null
  kills: number | null
  damage: number | null
  recordCount: number
  estimatedCount: number
  mergeSuspectedCount: number
}

export interface DateGroup {
  key: string
  label: string
  changes: PublicChange[]
}

export interface TrendPoint {
  label: string
  timestamp: string
  rp: number
  delta: number | null
}

export interface LegendUsage {
  key: string | null
  nameZh: string
  count: number
}

const sumIfComplete = (values: Array<number | null>): number | null => {
  if (!values.length || values.some((value) => value == null)) return null
  return values.reduce<number>((sum, value) => sum + (value ?? 0), 0)
}

export function calculateRangeStats(changes: PublicChange[]): RangeStats {
  return {
    rpDelta: sumIfComplete(changes.map((change) => change.rpDelta)),
    kills: sumIfComplete(changes.map((change) => change.killsDelta)),
    damage: sumIfComplete(changes.map((change) => change.damage)),
    recordCount: changes.length,
    estimatedCount: changes.filter((change) => change.isEstimated).length,
    mergeSuspectedCount: changes.filter(isMergeSuspected).length
  }
}

function dateKey(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SITE_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
}

function dateLabel(iso: string): string {
  return new Intl.DateTimeFormat('zh-CN', { timeZone: SITE_TZ, weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(iso))
}

export function groupChangesByDate(changes: PublicChange[]): DateGroup[] {
  const groups = new Map<string, DateGroup>()
  for (const change of [...changes].sort((a, b) => b.detectedAt.localeCompare(a.detectedAt))) {
    const key = dateKey(change.detectedAt)
    const group = groups.get(key) ?? { key, label: dateLabel(change.detectedAt), changes: [] }
    group.changes.push(change)
    groups.set(key, group)
  }
  return [...groups.values()]
}

export function buildRpTrend(playerRp: number | null, changes: PublicChange[]): TrendPoint[] {
  if (playerRp == null) return []
  const ascending = [...changes].sort((a, b) => a.detectedAt.localeCompare(b.detectedAt))
  const totalDelta = ascending.reduce((sum, change) => sum + (change.rpDelta ?? 0), 0)
  let currentRp = playerRp - totalDelta
  const points: TrendPoint[] = [{ label: '起点', timestamp: ascending[0]?.detectedAt ?? new Date().toISOString(), rp: currentRp, delta: null }]
  for (const change of ascending) {
    currentRp += change.rpDelta ?? 0
    points.push({ label: formatDate(change.detectedAt), timestamp: change.detectedAt, rp: currentRp, delta: change.rpDelta })
  }
  return points
}

export function getLegendUsage(changes: PublicChange[]): LegendUsage[] {
  const counts = new Map<string, LegendUsage>()
  for (const change of changes) {
    const key = change.legendKey ?? 'unknown'
    const existing = counts.get(key) ?? { key: change.legendKey, nameZh: change.legendNameZh, count: 0 }
    existing.count += 1
    counts.set(key, existing)
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5)
}
