import { db } from './index'

export interface GeneratedCardRow {
  share_id: string
  player_id: string | null
  range_start: string | null
  range_end: string | null
  snapshot_json: string
  template_snapshot: string
  created_at: string
}

export function insertCard(data: {
  shareId: string
  playerId?: string | null
  rangeStart?: string | null
  rangeEnd?: string | null
  snapshotJson: string
  templateSnapshot: string
}): void {
  db.prepare(
    `INSERT INTO generated_cards (share_id, player_id, range_start, range_end, snapshot_json, template_snapshot, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    data.shareId,
    data.playerId ?? null,
    data.rangeStart ?? null,
    data.rangeEnd ?? null,
    data.snapshotJson,
    data.templateSnapshot,
    new Date().toISOString()
  )
}

export function getCard(shareId: string): GeneratedCardRow | undefined {
  return db.prepare(`SELECT * FROM generated_cards WHERE share_id = ?`).get(shareId) as GeneratedCardRow | undefined
}
