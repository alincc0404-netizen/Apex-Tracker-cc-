import { db } from '../db'
import { getPlayerById, setSyncResult } from '../db/players'
import { insertSnapshot, latestSnapshot } from '../db/stats'
import { AdminOperationError } from '../types/admin'
import { diffSnapshots } from './diff'
import { fetchPlayerSnapshot, type ProviderError } from './provider'

const locks = new Set<string>()

export interface PlayerSyncSummary {
  capturedAt: string
  rank: string | null
  rp: number | null
  legendKey: string | null
  changeCreated: boolean
}

export function isPlayerSyncing(playerId: string): boolean {
  return locks.has(playerId)
}

function providerErrorCode(error: ProviderError): string {
  if (error.code === 'LIMIT') return 'PROVIDER_RATE_LIMITED'
  return 'PROVIDER_SYNC_FAILED'
}

export async function syncPlayerNow(playerId: string): Promise<PlayerSyncSummary> {
  if (locks.has(playerId)) throw new AdminOperationError('SYNC_IN_PROGRESS')
  const player = getPlayerById(playerId)
  if (!player) throw new AdminOperationError('PLAYER_NOT_FOUND')

  locks.add(playerId)
  try {
    const result = await fetchPlayerSnapshot(player.uid)
    if (!result.ok) {
      setSyncResult(playerId, 'failed', 'delayed')
      throw new AdminOperationError(providerErrorCode(result.error), result.error.message, result.error)
    }

    const previous = latestSnapshot(playerId)
    db.exec('BEGIN IMMEDIATE')
    try {
      insertSnapshot({
        playerId,
        rank: result.data.rankName,
        rp: result.data.rp,
        legendKey: result.data.legendKey,
        kills: result.data.kills,
        damage: result.data.damage,
        capturedAt: result.data.capturedAt,
        providerVersion: result.data.providerVersion,
        qualityFlags: result.data.qualityFlags
      })
      const current = latestSnapshot(playerId)
      const change = previous && current ? diffSnapshots(previous, current, playerId) : null
      setSyncResult(playerId, 'success', 'normal')
      db.exec('COMMIT')
      return {
        capturedAt: result.data.capturedAt,
        rank: result.data.rankName,
        rp: result.data.rp,
        legendKey: result.data.legendKey,
        changeCreated: change?.changeCreated ?? false
      }
    } catch (error) {
      try {
        db.exec('ROLLBACK')
      } catch {
        // Preserve the original database error.
      }
      setSyncResult(playerId, 'failed', 'delayed')
      throw new AdminOperationError('PROVIDER_SYNC_FAILED', '同步数据写入失败', error)
    }
  } finally {
    locks.delete(playerId)
  }
}
