import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { db } from '../db'

export interface MapSeed {
  key: string
  providerNames: string[]
  pageTitle?: string
  officialZhCnName?: string
  fallbackName?: string
}

export interface LegendSeed {
  key: string
  providerNames: string[]
  pageTitle?: string
  officialZhCnName?: string
}

export interface TemplateSeed {
  id: string
  name: string
  layoutPreset: string
  aspectRatio: string
  backgroundUrl: string | null
  colors: Record<string, string>
  status: string
  sortOrder: number
  isDefault: boolean
}

interface AssetPaths {
  maps: Record<string, string>
  legends: Record<string, string>
}

export interface SeedResult {
  maps: number
  legends: number
  templates: number
  importedAt: string
}

export function seedRoot(): string {
  return process.env.SEED_DIR ?? join(process.cwd(), 'seed')
}

function readJson<T>(rel: string): T {
  return JSON.parse(readFileSync(join(seedRoot(), rel), 'utf-8'))
}

/** 扫描 public/assets 目录重建图集清单（asset-paths.json 缺失时的自愈路径） */
function scanAssetDirs(): AssetPaths {
  const out: AssetPaths = { maps: {}, legends: {} }
  const scan = (kind: 'maps' | 'legends') => {
    const dir = join(process.cwd(), 'public', 'assets', kind)
    let files: string[] = []
    try {
      files = readdirSync(dir)
    } catch {
      return
    }
    for (const f of files.filter((x) => !x.startsWith('.'))) {
      const key = f.replace(/\.\w+$/, '')
      out[kind][key] = `/assets/${kind}/${f}`
    }
  }
  scan('maps')
  scan('legends')
  return out
}

/**
 * 幂等导入：全部按主键 upsert，可重复执行。
 * force=false 时（首启插件）仅在空库执行；CLI（npm run seed）始终执行。
 */
export function runSeedImport(): SeedResult {
  const importedAt = new Date().toISOString()

  let assetPaths: AssetPaths = { maps: {}, legends: {} }
  try {
    assetPaths = readJson<AssetPaths>('asset-paths.json')
  } catch {
    // 清单缺失（如新部署环境）时，直接扫描 public/assets 目录自愈
    assetPaths = scanAssetDirs()
  }

  const upsertMap = db.prepare(`
    INSERT INTO map_assets
      (map_key, provider_aliases, page_title, official_zh_cn_name, fallback_name, image_path, thumbnail_path, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(map_key) DO UPDATE SET
      provider_aliases=excluded.provider_aliases,
      page_title=excluded.page_title,
      official_zh_cn_name=excluded.official_zh_cn_name,
      fallback_name=excluded.fallback_name,
      image_path=excluded.image_path,
      thumbnail_path=excluded.thumbnail_path,
      updated_at=excluded.updated_at
  `)
  const mapsData = readJson<{ maps: MapSeed[] }>('maps.json')
  for (const m of mapsData.maps) {
    upsertMap.run(
      m.key,
      JSON.stringify(m.providerNames),
      m.pageTitle ?? null,
      m.officialZhCnName ?? null,
      m.fallbackName ?? m.officialZhCnName ?? null,
      assetPaths.maps[m.key] ?? null,
      assetPaths.maps[m.key] ?? null,
      importedAt
    )
  }

  const upsertLegend = db.prepare(`
    INSERT INTO legend_assets
      (legend_key, provider_aliases, page_title, official_zh_cn_name, portrait_path, avatar_path, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(legend_key) DO UPDATE SET
      provider_aliases=excluded.provider_aliases,
      page_title=excluded.page_title,
      official_zh_cn_name=excluded.official_zh_cn_name,
      portrait_path=excluded.portrait_path,
      avatar_path=excluded.avatar_path,
      updated_at=excluded.updated_at
  `)
  const legendsData = readJson<{ legends: LegendSeed[] }>('legends.json')
  for (const l of legendsData.legends) {
    upsertLegend.run(
      l.key,
      JSON.stringify(l.providerNames),
      l.pageTitle ?? null,
      l.officialZhCnName ?? null,
      assetPaths.legends[l.key] ?? null,
      assetPaths.legends[l.key] ?? null,
      importedAt
    )
  }

  const upsertTemplate = db.prepare(`
    INSERT INTO card_templates
      (id, name, layout_preset, aspect_ratio, background_url, colors, status, sort_order, is_default, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name=excluded.name,
      layout_preset=excluded.layout_preset,
      aspect_ratio=excluded.aspect_ratio,
      background_url=excluded.background_url,
      colors=excluded.colors,
      status=excluded.status,
      sort_order=excluded.sort_order,
      is_default=excluded.is_default
  `)
  const templatesData = readJson<{ templates: TemplateSeed[] }>('card-templates.json')
  for (const t of templatesData.templates) {
    upsertTemplate.run(
      t.id,
      t.name,
      t.layoutPreset,
      t.aspectRatio,
      t.backgroundUrl,
      JSON.stringify(t.colors),
      t.status,
      t.sortOrder,
      t.isDefault ? 1 : 0,
      importedAt
    )
  }

  db.prepare(`
    INSERT INTO app_meta (key, value, updated_at) VALUES ('seed_imported_at', ?, ?)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at
  `).run(importedAt, importedAt)

  return {
    maps: mapsData.maps.length,
    legends: legendsData.legends.length,
    templates: templatesData.templates.length,
    importedAt
  }
}

/** 库是否已导入过种子数据（按地图资源表判断） */
export function hasSeedData(): boolean {
  const row = db.prepare(`SELECT COUNT(*) AS n FROM map_assets`).get() as { n: number }
  return row.n > 0
}
