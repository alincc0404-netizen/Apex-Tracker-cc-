import { randomUUID } from 'node:crypto'
import { db } from './index'

export interface TemplateRow {
  id: string
  name: string
  layout_preset: string
  aspect_ratio: string
  background_url: string | null
  colors: string
  status: string
  sort_order: number
  is_default: number
  created_at: string
}

export interface TemplateObj {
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

export interface TemplateSeed {
  id?: string
  name: string
  layoutPreset: string
  aspectRatio?: string
  backgroundUrl?: string | null
  colors?: Record<string, string>
  status?: string
  sortOrder?: number
  isDefault?: boolean
}

function rowToObj(r: TemplateRow): TemplateObj {
  return {
    id: r.id,
    name: r.name,
    layoutPreset: r.layout_preset,
    aspectRatio: r.aspect_ratio,
    backgroundUrl: r.background_url,
    colors: safeParse(r.colors),
    status: r.status,
    sortOrder: r.sort_order,
    isDefault: !!r.is_default
  }
}

function safeParse(s: string): Record<string, string> {
  try {
    const v = JSON.parse(s || '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}

export function listTemplates(): TemplateObj[] {
  return (db.prepare(`SELECT * FROM card_templates ORDER BY sort_order`).all() as unknown as TemplateRow[]).map(rowToObj)
}

export function listEnabledTemplates(): TemplateObj[] {
  return (
    db.prepare(`SELECT * FROM card_templates WHERE status='enabled' ORDER BY sort_order`).all() as unknown as TemplateRow[]
  ).map(rowToObj)
}

export function getTemplate(id: string): TemplateObj | undefined {
  const r = db.prepare(`SELECT * FROM card_templates WHERE id = ?`).get(id) as TemplateRow | undefined
  return r ? rowToObj(r) : undefined
}

export function createTemplate(data: TemplateSeed): TemplateObj {
  const id = data.id ?? `tpl-${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`
  const count = (db.prepare(`SELECT COUNT(*) AS n FROM card_templates`).get() as { n: number }).n
  db.prepare(
    `INSERT INTO card_templates (id, name, layout_preset, aspect_ratio, background_url, colors, status, sort_order, is_default, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    data.name,
    data.layoutPreset,
    data.aspectRatio ?? '4:5',
    data.backgroundUrl ?? null,
    JSON.stringify(data.colors ?? {}),
    data.status ?? 'enabled',
    data.sortOrder ?? count + 1,
    data.isDefault ? 1 : 0,
    new Date().toISOString()
  )
  return getTemplate(id)!
}

export function updateTemplate(id: string, patch: Partial<TemplateObj>): TemplateObj | undefined {
  const sets: string[] = []
  const vals: (string | number | null)[] = []
  if (patch.name !== undefined) {
    sets.push('name = ?')
    vals.push(patch.name)
  }
  if (patch.layoutPreset !== undefined) {
    sets.push('layout_preset = ?')
    vals.push(patch.layoutPreset)
  }
  if (patch.aspectRatio !== undefined) {
    sets.push('aspect_ratio = ?')
    vals.push(patch.aspectRatio)
  }
  if (patch.backgroundUrl !== undefined) {
    sets.push('background_url = ?')
    vals.push(patch.backgroundUrl)
  }
  if (patch.colors !== undefined) {
    sets.push('colors = ?')
    vals.push(JSON.stringify(patch.colors))
  }
  if (patch.status !== undefined) {
    sets.push('status = ?')
    vals.push(patch.status)
  }
  if (patch.sortOrder !== undefined) {
    sets.push('sort_order = ?')
    vals.push(patch.sortOrder)
  }
  if (patch.isDefault === true) {
    db.prepare(`UPDATE card_templates SET is_default = 0`).run()
    sets.push('is_default = 1')
  }
  if (sets.length) {
    vals.push(id)
    db.prepare(`UPDATE card_templates SET ${sets.join(', ')} WHERE id = ?`).run(...vals)
  }
  return getTemplate(id)
}
