import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'

const slug = 'integration-player'
let tempDataDir = ''
let db: import('node:sqlite').DatabaseSync
let updateAdminPlayer: typeof import('../../server/services/admin').updateAdminPlayer

beforeAll(async () => {
  tempDataDir = mkdtempSync(join(tmpdir(), 'apex-tracker-integration-'))
  process.env.DATA_DIR = tempDataDir
  process.env.MOZAMBIQUE_API_KEY = ''

  const dbModule = await import('../../server/db')
  db = dbModule.db
  const playerId = randomUUID()
  db.prepare(
    `INSERT INTO players (id, uid, platform, display_name, slug, source_note, is_public, polling_enabled, status)
     VALUES (?, ?, 'PC', ?, ?, 'Steam', 0, 1, 'active')`
  ).run(playerId, 'fixture-uid', 'Original Name', slug)
  db.prepare(
    `INSERT INTO player_snapshots (player_id, rank, rp, legend_key, captured_at)
     VALUES (?, 'Gold III', 4200, 'wraith', ?)`
  ).run(playerId, '2026-08-08T08:00:00.000Z')

  ;({ updateAdminPlayer } = await import('../../server/services/admin'))
})

afterAll(() => {
  db?.close()
  delete process.env.DATA_DIR
  delete process.env.MOZAMBIQUE_API_KEY
  if (tempDataDir) rmSync(tempDataDir, { recursive: true, force: true })
})

describe('admin player regression guards', () => {
  it('persists every editable field without treating rank as editable', async () => {
    await updateAdminPlayer(slug, {
      displayName: 'Updated Name',
      sourceNote: 'EA',
      isPublic: true,
      pollingEnabled: false
    })

    const player = db.prepare(`SELECT * FROM players WHERE slug = ?`).get(slug) as Record<string, unknown>
    expect(player).toMatchObject({
      display_name: 'Updated Name',
      source_note: 'EA',
      is_public: 1,
      polling_enabled: 0
    })
    expect(db.prepare(`SELECT rank FROM player_snapshots WHERE player_id = ?`).get(String(player.id))).toMatchObject({ rank: 'Gold III' })
    expect(player.slug).toBe(slug)
  })

  it('forces disabled players to remain private and not polled', async () => {
    await updateAdminPlayer(slug, { status: 'disabled', isPublic: true, pollingEnabled: true })
    expect(db.prepare(`SELECT status, is_public, polling_enabled FROM players WHERE slug = ?`).get(slug)).toMatchObject({
      status: 'disabled',
      is_public: 0,
      polling_enabled: 0
    })
    await updateAdminPlayer(slug, { status: 'active' })
    expect(db.prepare(`SELECT is_public, polling_enabled FROM players WHERE slug = ?`).get(slug)).toMatchObject({
      is_public: 0,
      polling_enabled: 0
    })
  })

  it('has a dedicated delete endpoint before deletion behavior is implemented', () => {
    expect(
      existsSync(join(process.cwd(), 'server/api/admin/players/[slug].delete.ts'))
    ).toBe(true)
  })

  it('does not report manual sync success when the real Provider Adapter has no key', async () => {
    try {
      await updateAdminPlayer(slug, { action: 'sync' })
    } catch {
      // Provider failure is expected without a key.
    }
    const player = db.prepare(`SELECT last_result, data_status FROM players WHERE slug = ?`).get(slug) as Record<string, unknown>
    expect(player).toMatchObject({ last_result: 'failed', data_status: 'delayed' })
  })
})
