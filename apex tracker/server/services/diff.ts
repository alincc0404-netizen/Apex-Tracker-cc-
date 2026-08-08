/**
 * 快照差异计算（PRD §7.6）。
 * 相邻有效快照 → 一条幂等估算记录。
 */
import { insertChange, type SnapshotRow } from '../db/stats'

export const MAX_RP_DELTA = 10000
export const MIN_RP_DELTA = -1000

export interface DiffResult {
  changeCreated: boolean
  reason: 'created' | 'duplicate' | 'baseline' | 'no-change' | 'invalid'
}

export function diffSnapshots(prev: SnapshotRow, cur: SnapshotRow, playerId: string): DiffResult {
  // 击杀增量：累计值增加且可信；回退/口径变化 => null（不计算负击杀）
  let killsDelta: number | null = null
  if (cur.kills_tracker != null && prev.kills_tracker != null) {
    if (cur.kills_tracker >= prev.kills_tracker) {
      killsDelta = cur.kills_tracker - prev.kills_tracker
    } else {
      killsDelta = null
    }
  }

  // 伤害增量：可用则同击杀口径；缺失保存 null
  let damage: number | null = null
  if (
    cur.damage_tracker != null &&
    prev.damage_tracker != null &&
    cur.damage_tracker >= prev.damage_tracker
  ) {
    damage = cur.damage_tracker - prev.damage_tracker
  }

  // RP 变化：超出合理范围 => 数据异常，不生成正常记录
  let rpDelta: number | null = null
  if (cur.rp != null && prev.rp != null) {
    const d = cur.rp - prev.rp
    if (d >= MIN_RP_DELTA && d <= MAX_RP_DELTA) {
      rpDelta = d
    } else {
      return { changeCreated: false, reason: 'invalid' }
    }
  }

  // 击杀与 RP 均无变化（或均未知）=> 不生成
  const hasKills = killsDelta !== null && killsDelta !== 0
  const hasRp = rpDelta !== null && rpDelta !== 0
  if (!hasKills && !hasRp) {
    return { changeCreated: false, reason: 'no-change' }
  }

  const detectedAt = cur.captured_at
  const intervalStartAt = prev.captured_at
  const intervalEndAt = cur.captured_at
  const idempotencyKey = [
    playerId,
    intervalStartAt,
    intervalEndAt,
    cur.legend_key ?? '?',
    String(killsDelta ?? 'n'),
    String(rpDelta ?? 'n')
  ].join('|')

  const created = insertChange({
    playerId,
    detectedAt,
    intervalStartAt,
    intervalEndAt,
    mode: 'Ranked',
    legendKey: cur.legend_key,
    killsDelta,
    damage,
    rpDelta,
    qualityFlags: [],
    idempotencyKey
  })
  return { changeCreated: created, reason: created ? 'created' : 'duplicate' }
}
