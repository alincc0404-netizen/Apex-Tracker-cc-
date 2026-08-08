/**
 * 地图轮换服务：DB 持久化 + 新鲜度判断 + 真实 Provider 刷新（live 模式）。
 */
import { listRotations, upsertRotation } from '../db/rotations'
import { getMapAsset, resolveMapKey } from '../db/assets'
import { fetchMapRotation, MODE_META } from './provider'
import { isDemoMode, MAP_STALE_MS } from '../utils/config'
import { normalizeTimestamp } from '../utils/time'

export interface PublicMapRef {
  key: string | null
  nameZh: string
  imageUrl: string | null
}

export interface PublicMapMode {
  mode: string
  modeName: string
  currentMap: PublicMapRef
  currentStartAt: string | null
  currentEndAt: string | null
  nextMap: PublicMapRef
  nextStartAt: string | null
}

function mapRef(key: string | null): PublicMapRef {
  // key 可能是资产键，也可能是未匹配的原始 Provider 名称（存库时保留原名）
  const asset = key ? getMapAsset(key) : undefined
  if (asset) {
    return {
      key: asset.map_key,
      nameZh: asset.official_zh_cn_name ?? asset.fallback_name ?? asset.map_key,
      imageUrl: asset.image_path
    }
  }
  return { key: null, nameZh: key ?? '未知地图', imageUrl: null }
}

/** live 模式：缓存过期时从 Provider 刷新轮换 */
export async function refreshMapRotationIfNeeded(): Promise<void> {
  if (isDemoMode()) return
  const rows = listRotations()
  const now = Date.now()
  const stale =
    rows.length === 0 ||
    rows.some((r) => !r.next_start_at) ||
    rows.every((r) => !r.fetched_at || now - Date.parse(r.fetched_at) > MAP_STALE_MS)
  if (!stale) return

  const res = await fetchMapRotation()
  if (!res.ok) {
    console.warn(`[maps] 刷新失败：${res.error.message}`)
    return
  }
  const fetchedAt = new Date().toISOString()
  for (const m of res.modes) {
    const curKey = resolveMapKey(m.currentMapName ?? '') ?? m.currentMapName
    const nextKey = resolveMapKey(m.nextMapName ?? '') ?? m.nextMapName
    upsertRotation({
      mode: m.mode,
      currentMapKey: curKey,
      nextMapKey: nextKey,
      currentStartAt: m.currentStartAt,
      currentEndAt: m.currentEndAt,
      nextStartAt: m.nextStartAt,
      fetchedAt
    })
  }
  console.log(`[maps] 已刷新 ${res.modes.length} 个模式的轮换`)
}

export async function getPublicMapRotations(): Promise<{
  dataFreshness: string
  lastUpdatedAt: string
  modes: PublicMapMode[]
}> {
  if (!isDemoMode()) {
    const cachedRows = listRotations()
    const needsInitialSync = cachedRows.length === 0 || cachedRows.some((row) => !row.next_start_at)
    // 有缓存时先返回旧数据，后台刷新，避免 Provider 超时导致整页无响应。
    // 空缓存或旧库缺少下一张地图时间时等待一次首屏同步，确保数据完整。
    if (needsInitialSync) await refreshMapRotationIfNeeded()
    else void refreshMapRotationIfNeeded()
  }

  const rows = listRotations()
  const now = Date.now()
  const fresh = rows.some((r) => r.fetched_at && now - Date.parse(r.fetched_at) <= MAP_STALE_MS)
  const dataFreshness = rows.length === 0 ? 'stale' : fresh || isDemoMode() ? 'live' : 'stale'
  const lastUpdatedAt =
    rows
      .map((r) => r.fetched_at)
      .filter((v): v is string => !!v)
      .sort()
      .reverse()[0] ?? new Date().toISOString()

  const modes: PublicMapMode[] = rows.map((r) => ({
    mode: r.mode,
    modeName: MODE_META[r.mode] ?? r.mode,
    currentMap: mapRef(r.current_map_key),
    currentStartAt: normalizeTimestamp(r.current_start_at),
    currentEndAt: normalizeTimestamp(r.current_end_at),
    nextMap: mapRef(r.next_map_key),
    nextStartAt: normalizeTimestamp(r.next_start_at)
  }))

  return { dataFreshness, lastUpdatedAt, modes }
}
