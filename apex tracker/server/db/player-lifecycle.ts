import { db } from './index'
import { getPlayerBySlug } from './players'

export interface DeletedPlayerCounts {
  player: number
  snapshots: number
  changes: number
  cards: number
}

export function deletePlayerBySlug(slug: string, confirmDisplayName: string): DeletedPlayerCounts {
  const player = getPlayerBySlug(slug)
  if (!player) throw new Error('PLAYER_NOT_FOUND')
  if (player.display_name !== confirmDisplayName) throw new Error('DELETE_CONFIRMATION_MISMATCH')

  db.exec('BEGIN IMMEDIATE')
  try {
    const cards = Number(db.prepare(`DELETE FROM generated_cards WHERE player_id = ?`).run(player.id).changes)
    const changes = Number(db.prepare(`DELETE FROM estimated_stat_changes WHERE player_id = ?`).run(player.id).changes)
    const snapshots = Number(db.prepare(`DELETE FROM player_snapshots WHERE player_id = ?`).run(player.id).changes)
    const deleted = Number(db.prepare(`DELETE FROM players WHERE id = ?`).run(player.id).changes)
    if (deleted !== 1) throw new Error('PLAYER_DELETE_INCOMPLETE')
    db.exec('COMMIT')
    return { player: deleted, snapshots, changes, cards }
  } catch (error) {
    try {
      db.exec('ROLLBACK')
    } catch {
      // Preserve the original failure; the connection may already have rolled back.
    }
    throw error
  }
}
