/**
 * Admin 服务层：M3 起读写 SQLite。
 */
import {
  listPlayers,
  getPlayerBySlug,
  getPlayerByUid,
  createPlayer as dbCreatePlayer,
  updatePlayer as dbUpdatePlayer,
  listRecentSync
} from '../db/players'
import { deletePlayerBySlug } from '../db/player-lifecycle'
import { latestSnapshot } from '../db/stats'
import {
  listTemplates,
  createTemplate,
  updateTemplate,
  type TemplateObj,
  type TemplateSeed
} from '../db/templates'
import { listMapAssets, listLegendAssets } from '../db/assets'
import { db } from '../db'
import { makeSlug, iso } from '../utils/admin-auth'
import { resolveUid } from './provider'
import { AdminOperationError, type AdminPlayer } from '../types/admin'
import { isPlayerSyncing, syncPlayerNow } from './player-sync'

/* ---------------- 概览 ---------------- */

export function getAdminOverview() {
  const players = listPlayers()
  const total = players.length
  const publicCount = players.filter((p) => p.status === 'active' && p.is_public).length
  const polling = players.filter((p) => p.polling_enabled).length
  const delayed = players.filter((p) => p.data_status !== 'normal').length
  const disabled = players.filter((p) => p.status === 'disabled').length

  const count = (sql: string) => (db.prepare(sql).get() as { n: number }).n
  const mapsTotal = count(`SELECT COUNT(*) AS n FROM map_assets`)
  const mapsWithImage = count(`SELECT COUNT(*) AS n FROM map_assets WHERE image_path IS NOT NULL`)
  const legendsTotal = count(`SELECT COUNT(*) AS n FROM legend_assets`)
  const legendsWithImage = count(`SELECT COUNT(*) AS n FROM legend_assets WHERE portrait_path IS NOT NULL`)

  const seedMeta = db.prepare(`SELECT value FROM app_meta WHERE key='seed_imported_at'`).get() as
    | { value: string }
    | undefined

  const templates = listTemplates()

  const recent = listRecentSync(8).map((p) => ({
    slug: p.slug,
    displayName: p.display_name,
    lastSyncedAt: p.last_synced_at,
    lastResult: p.last_result,
    dataStatus: p.data_status,
    status: p.status
  }))

  return {
    provider: {
      name: 'Apex Legends Status (Mozambique)',
      status: 'ok',
      lastMapFetchAt: iso(Date.now() - 3 * 60 * 1000)
    },
    players: { total, public: publicCount, polling, delayed, disabled },
    assets: {
      maps: { total: mapsTotal, withImage: mapsWithImage },
      legends: { total: legendsTotal, withImage: legendsWithImage }
    },
    templates: {
      total: templates.length,
      enabled: templates.filter((t) => t.status === 'enabled').length
    },
    seed: { importedAt: seedMeta?.value ?? null },
    recent
  }
}

/* ---------------- 玩家管理 ---------------- */

function toAdminPlayer(p: ReturnType<typeof getPlayerBySlug>): AdminPlayer | null {
  if (!p) return null
  const snap = latestSnapshot(p.id)
  return {
    slug: p.slug,
    uid: p.uid,
    displayName: p.display_name,
    platform: 'PC',
    sourceNote: p.source_note === 'EA' ? 'EA' : 'Steam',
    rank: snap?.rank ?? null,
    rp: snap?.rp ?? null,
    legendKey: snap?.legend_key ?? null,
    isPublic: !!p.is_public,
    pollingEnabled: !!p.polling_enabled,
    lastSyncedAt: p.last_synced_at,
    lastResult: p.last_result === 'success' || p.last_result === 'failed' ? p.last_result : 'pending',
    dataStatus: p.data_status,
    status: p.status === 'disabled' ? 'disabled' : 'active'
  }
}

export function listAdminPlayers(): AdminPlayer[] {
  return listPlayers().map((p) => toAdminPlayer(p)!)
}

export async function createAdminPlayer(body: {
  uid?: string
  displayName?: string
  sourceNote?: string
  isPublic?: boolean
}) {
  const identifier = (body?.uid ?? '').trim()
  const displayName = (body?.displayName ?? '').trim()
  if (!identifier) throw new AdminOperationError('INVALID_PARAMS')
  if (displayName.length < 1 || displayName.length > 40) throw new AdminOperationError('INVALID_DISPLAY_NAME')
  if (body?.sourceNote !== undefined && body.sourceNote !== 'Steam' && body.sourceNote !== 'EA') {
    throw new AdminOperationError('INVALID_SOURCE')
  }
  // EA/Origin 名自动解析为真实数字 UID（解析失败时按名字绑定兜底）
  const uid = (await resolveUid(identifier)) ?? identifier
  if (getPlayerByUid(uid)) {
    throw new Error('DUPLICATE_UID')
  }
  const slug = makeSlug(displayName)
  if (getPlayerBySlug(slug)) {
    throw new Error('DUPLICATE_SLUG')
  }
  dbCreatePlayer({
    uid,
    displayName,
    slug,
    sourceNote: body?.sourceNote || 'Steam',
    isPublic: body?.isPublic ?? false
  })
  return { player: toAdminPlayer(getPlayerBySlug(slug))!, resolvedUid: uid, resolved: uid !== identifier }
}

export async function updateAdminPlayer(
  slug: string,
  body: {
    action?: 'sync' | 'edit' | 'toggle' | 'status'
    displayName?: string
    sourceNote?: string
    isPublic?: boolean
    pollingEnabled?: boolean
    status?: 'active' | 'disabled'
    rank?: string
  }
): Promise<AdminPlayer | null> {
  const player = getPlayerBySlug(slug)
  if (!player) return null
  if (body?.action === 'sync') {
    await syncAdminPlayer(slug)
    return toAdminPlayer(getPlayerBySlug(slug))
  }

  const keys = Object.keys(body ?? {}).filter((key) => body[key as keyof typeof body] !== undefined)
  const allowed = new Set(['displayName', 'sourceNote', 'isPublic', 'pollingEnabled', 'status'])
  if (body.action === 'edit') allowed.add('action')
  if (keys.some((key) => !allowed.has(key)) || (body.action && body.action !== 'edit' && body.action !== 'status' && body.action !== 'toggle')) {
    throw new AdminOperationError('INVALID_PARAMS')
  }
  if (body.displayName !== undefined) {
    const displayName = body.displayName.trim()
    if (displayName.length < 1 || displayName.length > 40) throw new AdminOperationError('INVALID_DISPLAY_NAME')
    body.displayName = displayName
  }
  if (body.sourceNote !== undefined && body.sourceNote !== 'Steam' && body.sourceNote !== 'EA') {
    throw new AdminOperationError('INVALID_SOURCE')
  }
  for (const key of ['isPublic', 'pollingEnabled'] as const) {
    if (body[key] !== undefined && typeof body[key] !== 'boolean') throw new AdminOperationError('INVALID_PARAMS')
  }
  if (body.status !== undefined && body.status !== 'active' && body.status !== 'disabled') {
    throw new AdminOperationError('INVALID_PARAMS')
  }
  const status = body.status ?? player.status
  dbUpdatePlayer(slug, {
    displayName: body.displayName,
    sourceNote: body.sourceNote,
    isPublic: status === 'disabled' ? false : body.isPublic,
    pollingEnabled: status === 'disabled' ? false : body.pollingEnabled,
    status
  })
  return toAdminPlayer(getPlayerBySlug(slug))
}

export async function syncAdminPlayer(slug: string) {
  const player = getPlayerBySlug(slug)
  if (!player) throw new AdminOperationError('PLAYER_NOT_FOUND')
  if (isPlayerSyncing(player.id)) throw new AdminOperationError('SYNC_IN_PROGRESS')
  const summary = await syncPlayerNow(player.id)
  return { summary, player: toAdminPlayer(getPlayerBySlug(slug)) }
}

export function deleteAdminPlayer(slug: string, confirmDisplayName: string) {
  const player = getPlayerBySlug(slug)
  if (!player) throw new AdminOperationError('PLAYER_NOT_FOUND')
  if (isPlayerSyncing(player.id)) throw new AdminOperationError('DELETE_IN_PROGRESS')
  try {
    return deletePlayerBySlug(slug, confirmDisplayName)
  } catch (error) {
    const code = error instanceof Error ? error.message : 'DELETE_FAILED'
    if (code === 'PLAYER_NOT_FOUND' || code === 'DELETE_CONFIRMATION_MISMATCH') {
      throw new AdminOperationError(code)
    }
    throw new AdminOperationError('DELETE_FAILED', '删除失败，数据已回滚', error)
  }
}

/* ---------------- 资源（只读） ---------------- */

export function listMaps() {
  return listMapAssets().map((r) => ({
    key: r.map_key,
    providerAliases: safeJson(r.provider_aliases),
    pageTitle: r.page_title,
    officialZhCnName: r.official_zh_cn_name,
    fallbackName: r.fallback_name,
    imagePath: r.image_path,
    updatedAt: r.updated_at
  }))
}

export function listLegends() {
  return listLegendAssets().map((r) => ({
    key: r.legend_key,
    providerAliases: safeJson(r.provider_aliases),
    pageTitle: r.page_title,
    officialZhCnName: r.official_zh_cn_name,
    portraitPath: r.portrait_path,
    updatedAt: r.updated_at
  }))
}

/* ---------------- 模板管理 ---------------- */

export function listAdminTemplates(): TemplateObj[] {
  return listTemplates()
}

export function createAdminTemplate(body: TemplateSeed & { name?: string }) {
  const name = (body?.name ?? '').trim()
  if (!name) throw new Error('INVALID_PARAMS')
  return createTemplate({
    name,
    layoutPreset: body.layoutPreset ?? 'hero-focus',
    aspectRatio: body.aspectRatio ?? '4:5',
    backgroundUrl: body.backgroundUrl ?? null,
    colors: body.colors ?? {},
    status: body.status ?? 'enabled',
    sortOrder: body.sortOrder,
    isDefault: body.isDefault ?? false
  })
}

export function updateAdminTemplate(id: string, body: Partial<TemplateObj>) {
  return updateTemplate(id, body)
}

/* ---------------- 工具 ---------------- */

function safeJson(s: string): string[] {
  try {
    const v = JSON.parse(s || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
