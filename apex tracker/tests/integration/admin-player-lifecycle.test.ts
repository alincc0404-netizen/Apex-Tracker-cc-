import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'

const slug = 'lifecycle-player'
let tempDataDir = ''
let db: import('node:sqlite').DatabaseSync
let admin: typeof import('../../server/services/admin')
let provider: typeof import('../../server/services/provider')

function seedRelatedData(playerId: string) {
  db.prepare(
    `INSERT INTO player_snapshots (player_id, rank, rp, legend_key, captured_at)
     VALUES (?, 'Gold III', 4200, 'wraith', ?)`
  ).run(playerId, '2026-08-08T08:00:00.000Z')
  db.prepare(
    `INSERT INTO estimated_stat_changes (id, player_id, detected_at, idempotency_key, rp_delta)
     VALUES (?, ?, ?, ?, 30)`
  ).run(randomUUID(), playerId, '2026-08-08T08:05:00.000Z', `fixture-${playerId}`)
  db.prepare(
    `INSERT INTO generated_cards (share_id, player_id, snapshot_json, template_snapshot)
     VALUES (?, ?, '{}', '{}')`
  ).run(`card-${playerId}`, playerId)
}

function relatedCounts(playerId: string) {
  return {
    players: Number((db.prepare(`SELECT COUNT(*) AS n FROM players WHERE id = ?`).get(playerId) as { n: number }).n),
    snapshots: Number((db.prepare(`SELECT COUNT(*) AS n FROM player_snapshots WHERE player_id = ?`).get(playerId) as { n: number }).n),
    changes: Number((db.prepare(`SELECT COUNT(*) AS n FROM estimated_stat_changes WHERE player_id = ?`).get(playerId) as { n: number }).n),
    cards: Number((db.prepare(`SELECT COUNT(*) AS n FROM generated_cards WHERE player_id = ?`).get(playerId) as { n: number }).n)
  }
}

beforeAll(async () => {
  tempDataDir = mkdtempSync(join(tmpdir(), 'apex-tracker-lifecycle-'))
  process.env.DATA_DIR = tempDataDir
  process.env.MOZAMBIQUE_API_KEY = 'fixture-only'
  const dbModule = await import('../../server/db')
  db = dbModule.db
  const playerId = randomUUID()
  db.prepare(
    `INSERT INTO players (id, uid, platform, display_name, slug, source_note, is_public, polling_enabled, status)
     VALUES (?, ?, 'PC', ?, ?, 'Steam', 1, 1, 'active')`
  ).run(playerId, 'fixture-uid', 'Lifecycle Player', slug)
  seedRelatedData(playerId)

  provider = await import('../../server/services/provider')
  vi.spyOn(provider, 'fetchPlayerSnapshot').mockResolvedValue({
    ok: true,
    data: {
      uid: 'fixture-uid',
      displayName: 'Lifecycle Player',
      avatarUrl: null,
      rankName: 'Platinum IV',
      rankDiv: 4,
      rp: 4230,
      legendKey: 'horizon',
      kills: 12,
      damage: 1100,
      capturedAt: '2026-08-08T09:00:00.000Z',
      providerVersion: 'fixture-provider',
      qualityFlags: []
    }
  })
  admin = await import('../../server/services/admin')
})

afterAll(() => {
  vi.restoreAllMocks()
  db?.close()
  delete process.env.DATA_DIR
  delete process.env.MOZAMBIQUE_API_KEY
  if (tempDataDir) rmSync(tempDataDir, { recursive: true, force: true })
})

describe('admin player lifecycle', () => {
  it('runs real adapter result through snapshot, diff and sync state', async () => {
    const result = await admin.syncAdminPlayer(slug)
    expect(result.summary).toMatchObject({ rank: 'Platinum IV', rp: 4230, legendKey: 'horizon', changeCreated: true })
    const player = db.prepare(`SELECT last_result, data_status FROM players WHERE slug = ?`).get(slug)
    expect(player).toMatchObject({ last_result: 'success', data_status: 'normal' })
    const playerRow = db.prepare(`SELECT id FROM players WHERE slug = ?`).get(slug) as { id: string }
    expect(db.prepare(`SELECT COUNT(*) AS n FROM player_snapshots WHERE player_id = ?`).get(playerRow.id)).toMatchObject({ n: 2 })
    expect(provider.fetchPlayerSnapshot).toHaveBeenCalledWith('fixture-uid')
  })

  it('rejects a concurrent sync for the same player', async () => {
    let resolveDeferred: (value: Awaited<ReturnType<typeof provider.fetchPlayerSnapshot>>) => void = () => undefined
    const deferred = new Promise<Awaited<ReturnType<typeof provider.fetchPlayerSnapshot>>>((resolve) => {
      resolveDeferred = resolve
    })
    vi.mocked(provider.fetchPlayerSnapshot).mockReturnValueOnce(deferred)
    const first = admin.syncAdminPlayer(slug)
    await Promise.resolve()
    await expect(admin.syncAdminPlayer(slug)).rejects.toMatchObject({ code: 'SYNC_IN_PROGRESS' })
    resolveDeferred({
      ok: true,
      data: {
        uid: 'fixture-uid',
        displayName: 'Lifecycle Player',
        avatarUrl: null,
        rankName: 'Platinum IV',
        rankDiv: 4,
        rp: 4230,
        legendKey: 'horizon',
        kills: 12,
        damage: 1100,
        capturedAt: '2026-08-08T10:00:00.000Z',
        providerVersion: 'fixture-provider',
        qualityFlags: []
      }
    })
    await first
  })

  it('preserves the latest successful timestamp and snapshot after provider failure', async () => {
    const before = db.prepare(`SELECT last_synced_at FROM players WHERE slug = ?`).get(slug) as { last_synced_at: string | null }
    const snapshotBefore = Number((db.prepare(`SELECT COUNT(*) AS n FROM player_snapshots WHERE player_id = (SELECT id FROM players WHERE slug = ?)`).get(slug) as { n: number }).n)
    vi.mocked(provider.fetchPlayerSnapshot).mockResolvedValueOnce({
      ok: false,
      error: { code: 'NO_KEY', message: 'fixture provider failure' }
    })

    await expect(admin.syncAdminPlayer(slug)).rejects.toMatchObject({ code: 'PROVIDER_SYNC_FAILED' })

    const after = db.prepare(`SELECT last_synced_at, last_result, data_status FROM players WHERE slug = ?`).get(slug)
    expect(after).toMatchObject({ last_synced_at: before.last_synced_at, last_result: 'failed', data_status: 'delayed' })
    expect(db.prepare(`SELECT COUNT(*) AS n FROM player_snapshots WHERE player_id = (SELECT id FROM players WHERE slug = ?)`).get(slug)).toMatchObject({ n: snapshotBefore })
  })

  it('rejects a mismatched delete without changing data', () => {
    const player = db.prepare(`SELECT id FROM players WHERE slug = ?`).get(slug) as { id: string }
    const before = relatedCounts(player.id)
    expect(() => admin.deleteAdminPlayer(slug, 'Wrong Name')).toThrowError(/DELETE_CONFIRMATION_MISMATCH/)
    expect(relatedCounts(player.id)).toEqual(before)
  })

  it('rolls back all child deletes when a later delete fails', () => {
    const player = db.prepare(`SELECT id FROM players WHERE slug = ?`).get(slug) as { id: string }
    const before = relatedCounts(player.id)
    db.exec(`CREATE TRIGGER fail_snapshot_delete BEFORE DELETE ON player_snapshots BEGIN SELECT RAISE(ABORT, 'fixture failure'); END`)
    expect(() => admin.deleteAdminPlayer(slug, 'Lifecycle Player')).toThrowError(/删除失败/)
    db.exec(`DROP TRIGGER fail_snapshot_delete`)
    expect(relatedCounts(player.id)).toEqual(before)
  })

  it('deletes player and all supported associations in one transaction', () => {
    const player = db.prepare(`SELECT id FROM players WHERE slug = ?`).get(slug) as { id: string }
    const deleted = admin.deleteAdminPlayer(slug, 'Lifecycle Player')
    expect(deleted).toMatchObject({ player: 1, snapshots: 3, changes: 2, cards: 1 })
    expect(relatedCounts(player.id)).toEqual({ players: 0, snapshots: 0, changes: 0, cards: 0 })
  })
})
