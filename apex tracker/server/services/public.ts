/**
 * Public 服务层：全部读 SQLite（M3 起替代内存 mock）。
 * 契约与 PRD §9 一致。
 */
import {
  listPublicPlayers,
  getPlayerBySlug,
  getPlayerById,
  type PlayerRow
} from '../db/players'
import {
  latestSnapshot,
  snapshotBefore,
  snapshotAtOrBefore,
  listChangesByPlayer,
  listChangesByPlayerRange,
  type ChangeRow
} from '../db/stats'
import { listEnabledTemplates, getTemplate } from '../db/templates'
import { getCard, insertCard } from '../db/cards'
import { getLegendAsset } from '../db/assets'
import { getPublicMapRotations, type PublicMapMode } from './maps'
import { AGGREGATION_TZ, dayBounds, formatInTz } from '../utils/time'

const iso = (ms: number) => new Date(ms).toISOString()

/* ---------------- 类型 ---------------- */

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

export interface CardRangeInput {
  type: 'day' | 'range'
  date?: string
  start?: string
  end?: string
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

export interface CardPreviewSuccess {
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

export type CardPreviewResult =
  | CardPreviewSuccess
  | { ok: false; reason: 'player-not-found' | 'invalid-range' | 'empty-range' | 'no-template' }

export type CardCreateResult =
  | { ok: true; shareId: string }
  | { ok: false; reason: 'player-not-found' | 'invalid-range' | 'empty-range' | 'no-template' }

/* ---------------- 辅助 ---------------- */

function legendRef(key: string | null): { nameZh: string; image: string | null } {
  const asset = key ? getLegendAsset(key) : undefined
  if (asset) {
    return {
      nameZh: asset.official_zh_cn_name ?? asset.page_title ?? key ?? '未知英雄',
      image: asset.portrait_path
    }
  }
  return { nameZh: '未知英雄', image: null }
}

function playerPublic(row: PlayerRow): PublicPlayer {
  const snap = latestSnapshot(row.id)
  const lg = legendRef(snap?.legend_key ?? null)
  const latest = listChangesByPlayer(row.id)[0]
  return {
    slug: row.slug,
    displayName: row.display_name,
    platform: 'PC',
    sourceNote: (row.source_note as 'Steam' | 'EA') ?? 'Steam',
    rank: snap?.rank ?? null,
    rp: snap?.rp ?? null,
    rpDelta: latest ? latest.rp_delta : null,
    legendKey: snap?.legend_key ?? null,
    legendNameZh: lg.nameZh,
    legendImage: lg.image,
    totalKills: snap?.kills_tracker ?? null,
    lastSyncedAt: row.last_synced_at,
    dataStatus: (row.data_status as 'normal' | 'delayed' | 'unavailable') ?? 'normal'
  }
}

function changePublic(c: ChangeRow): PublicChange {
  const lg = legendRef(c.legend_key)
  return {
    id: c.id,
    detectedAt: c.detected_at,
    legendKey: c.legend_key,
    legendNameZh: lg.nameZh,
    legendImage: lg.image,
    mode: c.mode === 'Ranked' ? 'Ranked' : 'Unknown',
    killsDelta: c.kills_delta,
    damage: c.damage,
    rpDelta: c.rp_delta,
    isEstimated: true,
    qualityFlags: safeJson(c.quality_flags)
  }
}

function safeJson(s: string | null): string[] {
  try {
    const v = JSON.parse(s ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

function resolveCardRange(range: CardRangeInput): { start: number; end: number; startLabel: string; endLabel: string } | null {
  if (range.type === 'day' && range.date) {
    const b = dayBounds(range.date)
    return { start: b.start, end: b.end, startLabel: range.date, endLabel: range.date }
  }
  if (range.type === 'range' && range.start && range.end && range.end >= range.start) {
    const s = dayBounds(range.start)
    const e = dayBounds(range.end)
    return { start: s.start, end: e.end, startLabel: range.start, endLabel: range.end }
  }
  return null
}

function visiblePlayer(slug: string): PlayerRow | undefined {
  const p = getPlayerBySlug(slug)
  return p && p.status === 'active' && p.is_public ? p : undefined
}

/* ---------------- Public API 函数 ---------------- */

export async function getMapRotations() {
  const data = await getPublicMapRotations()
  return {
    dataFreshness: data.dataFreshness,
    lastUpdatedAt: data.lastUpdatedAt,
    modes: data.modes as PublicMapMode[]
  }
}

export function getPlayers(query?: string) {
  const rows = listPublicPlayers(query)
  return {
    dataFreshness: 'live' as const,
    lastUpdatedAt: new Date().toISOString(),
    players: rows.map(playerPublic)
  }
}

export function getPlayerBySlugPublic(slug: string) {
  const p = visiblePlayer(slug)
  if (!p) return null
  return {
    dataFreshness: 'live' as const,
    lastUpdatedAt: new Date().toISOString(),
    player: playerPublic(p)
  }
}

export function getChangesBySlugPublic(slug: string) {
  const p = visiblePlayer(slug)
  if (!p) return null
  return {
    dataFreshness: 'live' as const,
    lastUpdatedAt: new Date().toISOString(),
    changes: listChangesByPlayer(p.id).map(changePublic)
  }
}

export function getTemplates() {
  return {
    dataFreshness: 'live' as const,
    lastUpdatedAt: new Date().toISOString(),
    templates: listEnabledTemplates()
  }
}

export function computeCardPreview(slug: string, range: CardRangeInput): CardPreviewResult {
  const player = visiblePlayer(slug)
  if (!player) return { ok: false, reason: 'player-not-found' }

  const bounds = resolveCardRange(range)
  if (!bounds) return { ok: false, reason: 'invalid-range' }

  const changes = listChangesByPlayerRange(player.id, bounds.start, bounds.end)
  if (changes.length === 0) return { ok: false, reason: 'empty-range' }

  const startIso = iso(bounds.start)
  const endIso = iso(bounds.end)
  const before = snapshotBefore(player.id, startIso)
  const atEnd = snapshotAtOrBefore(player.id, endIso)
  const startRp = before?.rp ?? null
  const endRp = atEnd?.rp ?? null
  const rpDelta = startRp != null && endRp != null ? endRp - startRp : null

  const legendKeys: string[] = []
  for (const c of changes) {
    if (c.legend_key && !legendKeys.includes(c.legend_key)) legendKeys.push(c.legend_key)
  }
  const legends = legendKeys.map((k) => {
    const lg = legendRef(k)
    return { key: k, nameZh: lg.nameZh, image: lg.image }
  })

  const killsArr = changes.filter((c) => c.kills_delta != null && c.kills_delta >= 0).map((c) => c.kills_delta as number)
  const totalKills = killsArr.length > 0 ? killsArr.reduce((s, n) => s + n, 0) : null

  const damageArr = changes.filter((c) => c.damage != null).map((c) => c.damage as number)
  const totalDamage = damageArr.length > 0 ? damageArr.reduce((s, n) => s + n, 0) : null

  return {
    ok: true,
    player: playerPublic(player),
    range: {
      start: startIso,
      end: endIso,
      startLabel: bounds.startLabel,
      endLabel: bounds.endLabel,
      startDisplay: formatInTz(startIso),
      endDisplay: formatInTz(endIso)
    },
    summary: {
      startRp,
      endRp,
      rpDelta,
      legends,
      totalKills,
      totalDamage,
      changeCount: changes.length
    },
    timezone: AGGREGATION_TZ
  }
}

export function createCard(slug: string, range: CardRangeInput, templateId: string): CardCreateResult {
  const preview = computeCardPreview(slug, range)
  if (!preview.ok) return preview

  const enabled = listEnabledTemplates()
  const chosen =
    (templateId ? getTemplate(templateId) : undefined) ??
    enabled.find((t) => t.isDefault) ??
    enabled[0]
  if (!chosen) return { ok: false, reason: 'no-template' }

  const player = getPlayerBySlug(slug)
  const shareId = Math.random().toString(36).slice(2, 10)
  insertCard({
    shareId,
    playerId: player?.id ?? null,
    rangeStart: preview.range.start,
    rangeEnd: preview.range.end,
    snapshotJson: JSON.stringify({ player: preview.player, range: preview.range, summary: preview.summary }),
    templateSnapshot: JSON.stringify(chosen)
  })
  return { ok: true, shareId }
}

export function getSharedCard(shareId: string) {
  const row = getCard(shareId)
  if (!row) return null
  let snap: { player: PublicPlayer; range: CardPreviewSuccess['range']; summary: CardSummary }
  let tpl: unknown
  try {
    snap = JSON.parse(row.snapshot_json)
    tpl = JSON.parse(row.template_snapshot)
  } catch {
    return null
  }
  return {
    card: { shareId: row.share_id, player: snap.player, range: snap.range, summary: snap.summary, template: tpl, createdAt: row.created_at },
    timezone: AGGREGATION_TZ
  }
}

export { getPlayerById }
