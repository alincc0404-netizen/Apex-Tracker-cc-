import { db } from './index'

export interface MapAssetRow {
  map_key: string
  provider_aliases: string
  page_title: string | null
  official_zh_cn_name: string | null
  fallback_name: string | null
  image_path: string | null
  thumbnail_path: string | null
  updated_at: string
}

export interface LegendAssetRow {
  legend_key: string
  provider_aliases: string
  page_title: string | null
  official_zh_cn_name: string | null
  portrait_path: string | null
  avatar_path: string | null
  updated_at: string
}

export function listMapAssets(): MapAssetRow[] {
  return db.prepare(`SELECT * FROM map_assets ORDER BY map_key`).all() as unknown as MapAssetRow[]
}

export function listLegendAssets(): LegendAssetRow[] {
  return db.prepare(`SELECT * FROM legend_assets ORDER BY legend_key`).all() as unknown as LegendAssetRow[]
}

export function getMapAsset(key: string): MapAssetRow | undefined {
  return db.prepare(`SELECT * FROM map_assets WHERE map_key = ?`).get(key) as unknown as MapAssetRow | undefined
}

export function getLegendAsset(key: string): LegendAssetRow | undefined {
  return db.prepare(`SELECT * FROM legend_assets WHERE legend_key = ?`).get(key) as unknown as LegendAssetRow | undefined
}

function aliasesOf(json: string): string[] {
  try {
    const a = JSON.parse(json || '[]')
    return Array.isArray(a) ? a : []
  } catch {
    return []
  }
}

/** 按 Provider 地图名解析内部键（别名优先，其次内部键直配） */
export function resolveMapKey(providerName: string): string | null {
  const name = providerName.trim().toLowerCase()
  for (const r of listMapAssets()) {
    if (aliasesOf(r.provider_aliases).some((a) => a.toLowerCase() === name)) return r.map_key
  }
  const direct = listMapAssets().find((r) => r.map_key.toLowerCase() === name)
  return direct ? direct.map_key : null
}

/** 按 Provider 英雄名解析内部键 */
export function resolveLegendKey(providerName: string): string | null {
  const name = providerName.trim().toLowerCase()
  for (const r of listLegendAssets()) {
    if (aliasesOf(r.provider_aliases).some((a) => a.toLowerCase() === name)) return r.legend_key
  }
  const direct = listLegendAssets().find((r) => r.legend_key.toLowerCase() === name)
  return direct ? direct.legend_key : null
}
