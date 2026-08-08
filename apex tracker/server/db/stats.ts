import { randomUUID } from 'node:crypto'
import { db } from './index'

const iso = (ms: number) => new Date(ms).toISOString()

export interface SnapshotRow {
  id: number
  player_id: string
  rank: string | null
  rp: number | null
  legend_key: string | null
  kills_tracker: number | null
  damage_tracker: number | null
  captured_at: string
  provider_version: string | null
  quality_flags: string | null
  created_at: string
}

export function insertSnapshot(data: {
  playerId: string
  rank?: string | null
  rp?: number | null
  legendKey?: string | null
  kills?: number | null
  damage?: number | null
  capturedAt: string
  providerVersion?: string
  qualityFlags?: string[]
}): void {
  db.prepare(
    `INSERT INTO player_snapshots (player_id, rank, rp, legend_key, kills_tracker, damage_tracker, captured_at, provider_version, quality_flags)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    data.playerId,
    data.rank ?? null,
    data.rp ?? null,
    data.legendKey ?? null,
    data.kills ?? null,
    data.damage ?? null,
    data.capturedAt,
    data.providerVersion ?? 'bridge-v5',
    JSON.stringify(data.qualityFlags ?? [])
  )
}

export function latestSnapshot(playerId: string): SnapshotRow | undefined {
  return db
    .prepare(`SELECT * FROM player_snapshots WHERE player_id = ? ORDER BY captured_at DESC LIMIT 1`)
    .get(playerId) as unknown as SnapshotRow | undefined
}

/** captured_at < ts 的最近一条快照 */
export function snapshotBefore(playerId: string, ts: string): SnapshotRow | undefined {
  return db
    .prepare(`SELECT * FROM player_snapshots WHERE player_id = ? AND captured_at < ? ORDER BY captured_at DESC LIMIT 1`)
    .get(playerId, ts) as unknown as SnapshotRow | undefined
}

/** captured_at <= ts 的最近一条快照 */
export function snapshotAtOrBefore(playerId: string, ts: string): SnapshotRow | undefined {
  return db
    .prepare(`SELECT * FROM player_snapshots WHERE player_id = ? AND captured_at <= ? ORDER BY captured_at DESC LIMIT 1`)
    .get(playerId, ts) as unknown as SnapshotRow | undefined
}

export function listSnapshots(playerId: string, limit = 50): SnapshotRow[] {
  return db
    .prepare(`SELECT * FROM player_snapshots WHERE player_id = ? ORDER BY captured_at DESC LIMIT ?`)
    .all(playerId, limit) as unknown as SnapshotRow[]
}

export interface ChangeRow {
  id: string
  player_id: string
  source: string
  detected_at: string
  interval_start_at: string | null
  interval_end_at: string | null
  mode: string | null
  legend_key: string | null
  kills_delta: number | null
  damage: number | null
  rp_delta: number | null
  quality_flags: string | null
  idempotency_key: string
  created_at: string
}

/** 幂等插入：idempotency_key 唯一冲突时忽略，返回是否真正插入 */
export function insertChange(data: {
  playerId: string
  detectedAt: string
  intervalStartAt: string | null
  intervalEndAt: string | null
  mode?: string | null
  legendKey?: string | null
  killsDelta?: number | null
  damage?: number | null
  rpDelta?: number | null
  qualityFlags?: string[]
  idempotencyKey: string
}): boolean {
  const res = db
    .prepare(
      `INSERT OR IGNORE INTO estimated_stat_changes
        (id, player_id, source, detected_at, interval_start_at, interval_end_at, mode, legend_key, kills_delta, damage, rp_delta, quality_flags, idempotency_key)
       VALUES (?, ?, 'estimated', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      randomUUID(),
      data.playerId,
      data.detectedAt,
      data.intervalStartAt,
      data.intervalEndAt,
      data.mode ?? 'Ranked',
      data.legendKey ?? null,
      data.killsDelta ?? null,
      data.damage ?? null,
      data.rpDelta ?? null,
      JSON.stringify(data.qualityFlags ?? []),
      data.idempotencyKey
    )
  return res.changes > 0
}

export function listChangesByPlayer(playerId: string): ChangeRow[] {
  return db
    .prepare(`SELECT * FROM estimated_stat_changes WHERE player_id = ? ORDER BY detected_at DESC`)
    .all(playerId) as unknown as ChangeRow[]
}

export function listChangesByPlayerRange(playerId: string, startMs: number, endMs: number): ChangeRow[] {
  return db
    .prepare(
      `SELECT * FROM estimated_stat_changes WHERE player_id = ? AND ? <= detected_at AND detected_at < ? ORDER BY detected_at ASC`
    )
    .all(playerId, iso(startMs), iso(endMs)) as unknown as ChangeRow[]
}
