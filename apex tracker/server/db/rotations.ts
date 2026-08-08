import { db } from './index'

export interface RotationRow {
  id: number
  mode: string
  current_map_key: string | null
  next_map_key: string | null
  current_start_at: string | null
  current_end_at: string | null
  next_start_at: string | null
  fetched_at: string | null
}

export function upsertRotation(data: {
  mode: string
  currentMapKey?: string | null
  nextMapKey?: string | null
  currentStartAt?: string | null
  currentEndAt?: string | null
  nextStartAt?: string | null
  fetchedAt: string
}): void {
  db.prepare(
    `INSERT INTO map_rotations (mode, current_map_key, next_map_key, current_start_at, current_end_at, next_start_at, fetched_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(mode) DO UPDATE SET
       current_map_key=excluded.current_map_key,
       next_map_key=excluded.next_map_key,
       current_start_at=excluded.current_start_at,
       current_end_at=excluded.current_end_at,
       next_start_at=excluded.next_start_at,
       fetched_at=excluded.fetched_at`
  ).run(
    data.mode,
    data.currentMapKey ?? null,
    data.nextMapKey ?? null,
    data.currentStartAt ?? null,
    data.currentEndAt ?? null,
    data.nextStartAt ?? null,
    data.fetchedAt
  )
}

export function listRotations(): RotationRow[] {
  return db.prepare(`SELECT * FROM map_rotations`).all() as unknown as RotationRow[]
}

export function getRotation(mode: string): RotationRow | undefined {
  return db.prepare(`SELECT * FROM map_rotations WHERE mode = ?`).get(mode) as unknown as RotationRow | undefined
}
