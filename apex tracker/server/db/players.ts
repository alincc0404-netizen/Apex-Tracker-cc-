import { randomUUID } from 'node:crypto'
import { db } from './index'

export interface PlayerRow {
  id: string
  uid: string
  platform: string
  display_name: string
  slug: string
  source_note: string | null
  is_public: number
  polling_enabled: number
  status: string
  last_synced_at: string | null
  last_result: string
  data_status: string
  created_at: string
}

export interface NewPlayer {
  uid: string
  platform?: string
  displayName: string
  slug: string
  sourceNote?: string
  isPublic?: boolean
}

export function listPlayers(): PlayerRow[] {
  return db.prepare(`SELECT * FROM players ORDER BY created_at DESC`).all() as unknown as PlayerRow[]
}

export function listPublicPlayers(query?: string): PlayerRow[] {
  const q = (query ?? '').trim()
  if (!q) {
    return db.prepare(`SELECT * FROM players WHERE status='active' AND is_public=1 ORDER BY display_name`).all() as unknown as PlayerRow[]
  }
  const like = `%${q}%`
  return db
    .prepare(
      `SELECT * FROM players WHERE status='active' AND is_public=1 AND (display_name LIKE ? OR slug LIKE ?) ORDER BY display_name`
    )
    .all(like, like) as unknown as PlayerRow[]
}

export function getPlayerBySlug(slug: string): PlayerRow | undefined {
  return db.prepare(`SELECT * FROM players WHERE slug = ?`).get(slug) as unknown as PlayerRow | undefined
}

export function getPlayerById(id: string): PlayerRow | undefined {
  return db.prepare(`SELECT * FROM players WHERE id = ?`).get(id) as unknown as PlayerRow | undefined
}

export function getPlayerByUid(uid: string): PlayerRow | undefined {
  return db.prepare(`SELECT * FROM players WHERE uid = ?`).get(uid) as unknown as PlayerRow | undefined
}

export function createPlayer(data: NewPlayer): PlayerRow {
  const id = randomUUID()
  db.prepare(
    `INSERT INTO players (id, uid, platform, display_name, slug, source_note, is_public, polling_enabled, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'active', ?)`
  ).run(
    id,
    data.uid,
    data.platform ?? 'PC',
    data.displayName,
    data.slug,
    data.sourceNote ?? null,
    data.isPublic ? 1 : 0,
    new Date().toISOString()
  )
  return getPlayerById(id)!
}

export function updatePlayer(
  slug: string,
  patch: { displayName?: string; sourceNote?: string; isPublic?: boolean; pollingEnabled?: boolean; status?: string }
): PlayerRow | undefined {
  const sets: string[] = []
  const vals: (string | number)[] = []
  if (patch.displayName !== undefined) {
    sets.push('display_name = ?')
    vals.push(patch.displayName)
  }
  if (patch.sourceNote !== undefined) {
    sets.push('source_note = ?')
    vals.push(patch.sourceNote)
  }
  if (patch.isPublic !== undefined) {
    sets.push('is_public = ?')
    vals.push(patch.isPublic ? 1 : 0)
  }
  if (patch.pollingEnabled !== undefined) {
    sets.push('polling_enabled = ?')
    vals.push(patch.pollingEnabled ? 1 : 0)
  }
  if (patch.status !== undefined) {
    sets.push('status = ?')
    vals.push(patch.status)
  }
  if (sets.length) {
    vals.push(slug)
    db.prepare(`UPDATE players SET ${sets.join(', ')} WHERE slug = ?`).run(...vals)
  }
  return getPlayerBySlug(slug)
}

export function setSyncResult(id: string, result: 'success' | 'failed', dataStatus?: string): void {
  if (result === 'success') {
    db.prepare(`UPDATE players SET last_synced_at = ?, last_result = ?, data_status = ? WHERE id = ?`).run(
      new Date().toISOString(),
      result,
      dataStatus ?? 'normal',
      id
    )
    return
  }
  db.prepare(`UPDATE players SET last_result = ?, data_status = ? WHERE id = ?`).run(
    result,
    dataStatus ?? 'delayed',
    id
  )
}

export function listRecentSync(limit = 8): PlayerRow[] {
  return db
    .prepare(`SELECT * FROM players ORDER BY COALESCE(last_synced_at, created_at) DESC LIMIT ?`)
    .all(limit) as unknown as PlayerRow[]
}
