/**
 * Provider Adapter：隔离 Apex Legends Status (Mozambique) API。
 * 解析逻辑复用旧单文件应用 index.html 中已实测的字段结构（global.total / global.rank）。
 * M3 仅支持 PC 平台，uid 轮询（bridge v5, merge=1）。
 */
import { API_KEY } from '../utils/config'
import { httpGet } from '../utils/http'
import { normalizeTimestamp } from '../utils/time'

const BASE = 'https://api.mozambiquehe.re'

export interface ProviderError {
  code: 'AUTH' | 'NF' | 'LIMIT' | 'HTTP' | 'BADJSON' | 'API' | 'EMPTY' | 'NET' | 'NO_KEY'
  message: string
}

export interface ProviderPlayerData {
  uid: string | null
  displayName: string | null
  avatarUrl: string | null
  rankName: string | null
  rankDiv: number | null
  rp: number | null
  legendKey: string | null
  kills: number | null
  damage: number | null
  capturedAt: string
  providerVersion: string
  qualityFlags: string[]
}

export interface ProviderMapMode {
  mode: string
  modeName: string
  currentMapName: string | null
  nextMapName: string | null
  currentStartAt: string | null
  currentEndAt: string | null
  nextStartAt: string | null
}

/* ---------------- 基础解析 ---------------- */

function statNum(o: unknown): number | null {
  if (o == null) return null
  if (typeof o === 'number') return Number.isFinite(o) ? o : null
  if (typeof o === 'object') {
    const v = (o as { value?: unknown }).value
    if (v !== undefined) {
      const n = parseFloat(String(v))
      return Number.isNaN(n) ? null : n
    }
    return null
  }
  const n = parseFloat(String(o).replace(/[^\d.\-+]/g, ''))
  return Number.isNaN(n) ? null : n
}

function statStr(o: unknown): string | null {
  if (o == null) return null
  if (typeof o === 'string') return o || null
  if (typeof o === 'object') {
    const rec = o as { name?: unknown; displayName?: unknown; tierName?: unknown }
    return statStr(rec.name) ?? statStr(rec.displayName) ?? statStr(rec.tierName)
  }
  return String(o) || null
}

const RANK_ZH: Record<string, string> = {
  rookie: '新秀',
  bronze: '青铜',
  silver: '白银',
  gold: '黄金',
  platinum: '白金',
  diamond: '钻石',
  master: '大师',
  apex_predator: '猎杀者',
  predator: '猎杀者'
}

export function rankDisplay(rankName: string | null, rankDiv: number | null): string | null {
  if (!rankName) return null
  const base = RANK_ZH[rankName.trim().toLowerCase().replace(/\s+/g, '_')] ?? rankName
  return rankDiv != null ? `${base}${rankDiv}` : base
}

export function legendKeyOf(name: string | null): string | null {
  if (!name) return null
  return name.trim().toLowerCase()
}

/* ---------------- 玩家快照 ---------------- */

export function parsePlayerSnapshot(json: unknown): ProviderPlayerData {
  const root = (json as any) ?? {}
  const g = root.global ?? {}
  // 真实 v5 响应：累计统计在顶层 total（{name,value} 对象）；global.total 可能是空数组
  const rootTotal = root.total
  const total =
    rootTotal && typeof rootTotal === 'object' && !Array.isArray(rootTotal) ? rootTotal : {}
  const rank = g.rank && typeof g.rank === 'object' ? g.rank : {}
  const realtime = root.realtime ?? {}
  const legends = root.legends ?? {}

  const legendName = statStr(realtime.selectedLegend) ?? statStr(legends?.selected?.LegendName) ?? statStr(legends?.selected?.legendName)
  const legendKey = legendKeyOf(legendName)

  const kills = statNum(total.kills)
  const damage = statNum(total.damage)
  const rp = statNum(rank.rankScore)

  const flags: string[] = []
  if (!kills) flags.push('kills-unavailable')
  if (!damage) flags.push('damage-unavailable')
  if (!legendKey) flags.push('legend-unavailable')
  if (!rp) flags.push('rank-unavailable')

  return {
    uid: statStr(g.uid),
    displayName: statStr(g.name),
    avatarUrl: statStr(g.avatar),
    rankName: rankDisplay(statStr(rank.rankName), statNum(rank.rankDiv)),
    rankDiv: statNum(rank.rankDiv),
    rp,
    legendKey,
    kills,
    damage,
    capturedAt: new Date().toISOString(),
    providerVersion: 'bridge-v5',
    qualityFlags: flags
  }
}

export async function fetchPlayerSnapshot(identifier: string): Promise<{ ok: true; data: ProviderPlayerData } | { ok: false; error: ProviderError }> {
  if (!API_KEY) return { ok: false, error: { code: 'NO_KEY', message: '未配置 MOZAMBIQUE_API_KEY' } }
  // identifier 为纯数字时按 UID 查询；否则按 EA/Origin 名查询
  const numeric = /^\d+$/.test(identifier.trim())
  const qs = numeric ? `uid=${encodeURIComponent(identifier)}` : `player=${encodeURIComponent(identifier)}`
  const url = `${BASE}/bridge?${qs}&platform=PC&version=5&merge=1`
  try {
    const { status, text } = await httpGet(
      url,
      { Authorization: API_KEY, Accept: '*/*' },
      20000
    )
    if (status === 401 || status === 403) return { ok: false, error: { code: 'AUTH', message: `API Key 无效 (HTTP ${status})` } }
    if (status === 404) return { ok: false, error: { code: 'NF', message: '未找到该玩家，请核对 UID 与平台' } }
    if (status === 429) return { ok: false, error: { code: 'LIMIT', message: '请求过于频繁，已达 API 限流' } }
    if (!status || status >= 500) return { ok: false, error: { code: 'HTTP', message: `请求失败 (HTTP ${status || '?'})` } }

    let json: unknown
    try {
      json = JSON.parse(text)
    } catch {
      return { ok: false, error: { code: 'BADJSON', message: '返回内容无法解析' } }
    }
    const errMsg = statStr((json as any)?.Error) ?? statStr((json as any)?.error)
    if (errMsg) {
      if (/key|auth/i.test(errMsg)) return { ok: false, error: { code: 'AUTH', message: `API Key 无效: ${errMsg}` } }
      if (/not\s*found|unknown/i.test(errMsg)) return { ok: false, error: { code: 'NF', message: '未找到该玩家，请核对 UID 与平台' } }
      return { ok: false, error: { code: 'API', message: errMsg } }
    }
    if (!(json as any)?.global) return { ok: false, error: { code: 'EMPTY', message: '返回数据为空，该玩家可能设置了隐私或数据暂未收录' } }

    return { ok: true, data: parsePlayerSnapshot(json) }
  } catch (e) {
    return { ok: false, error: { code: 'NET', message: `网络错误: ${e instanceof Error ? e.message : String(e)}` } }
  }
}

/**
 * 把 EA/Origin 名或 UID 解析为真实数字 UID：
 * 纯数字直接返回；否则通过 bridge 解析。解析失败返回 null（可保留名字绑定兜底）。
 */
export async function resolveUid(identifier: string): Promise<string | null> {
  const id = identifier.trim()
  if (/^\d+$/.test(id)) return id
  const res = await fetchPlayerSnapshot(id)
  return res.ok ? res.data.uid : null
}

/* ---------------- 地图轮换 ---------------- */

export const MODE_META: Record<string, string> = {
  battle_royale: '大逃杀',
  ranked: '排位赛',
  arenas: '竞技场',
  control: '控制',
  mixtape: '混合模式',
  wildcard: '混合模式',
  ltm: '限时模式',
  winter_express: '冬运快线'
}

export function parseMapRotation(json: unknown): ProviderMapMode[] {
  const out: ProviderMapMode[] = []
  for (const [key, value] of Object.entries((json as any) ?? {})) {
    const v = value as any
    if (!v || typeof v !== 'object' || (!v.current && !v.next)) continue
    out.push({
      mode: key,
      modeName: MODE_META[key] ?? key,
      currentMapName: statStr(v.current?.map),
      nextMapName: statStr(v.next?.map),
      currentStartAt: normalizeTimestamp(v.current?.start),
      currentEndAt: normalizeTimestamp(v.current?.end),
      nextStartAt: normalizeTimestamp(v.next?.start)
    })
  }
  return out
}

export async function fetchMapRotation(): Promise<{ ok: true; modes: ProviderMapMode[] } | { ok: false; error: ProviderError }> {
  if (!API_KEY) return { ok: false, error: { code: 'NO_KEY', message: '未配置 MOZAMBIQUE_API_KEY' } }
  const url = `${BASE}/maprotation?version=2`
  try {
    // maprotation currently returns HTTP 406 when Accept is constrained to
    // application/json; it still returns JSON for a generic Accept header.
    const { status, text } = await httpGet(
      url,
      { Authorization: API_KEY, Accept: '*/*' },
      15000
    )
    if (status !== 200) return { ok: false, error: { code: 'HTTP', message: `地图接口请求失败 (HTTP ${status})` } }
    let json: unknown
    try {
      json = JSON.parse(text)
    } catch {
      return { ok: false, error: { code: 'BADJSON', message: '地图返回无法解析' } }
    }
    const modes = parseMapRotation(json)
    if (!modes.length) return { ok: false, error: { code: 'EMPTY', message: '地图返回为空' } }
    return { ok: true, modes }
  } catch (e) {
    return { ok: false, error: { code: 'NET', message: `网络错误: ${e instanceof Error ? e.message : String(e)}` } }
  }
}
