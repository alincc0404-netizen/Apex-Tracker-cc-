/**
 * 演示数据种子（M3）：无 API Key（演示模式）时把 mock 数据导入 SQLite，
 * 使前台/后台/建卡在无真实数据源时也可完整演示。真实模式不导入。
 */
import { isDemoMode } from '../utils/config'
import { db } from '../db'
import { mockChanges, mockMapRotations, mockPlayers } from '../mocks/data'
import { createPlayer, getPlayerByUid, setSyncResult } from '../db/players'
import { insertChange, insertSnapshot } from '../db/stats'
import { upsertRotation } from '../db/rotations'
import { getAdminByAccount, createAdmin } from '../db/admin'
import { hashPassword } from '../utils/password'
import { resolveUid } from './provider'
import { makeSlug } from '../utils/admin-auth'
import { makeSlug } from '../utils/admin-auth'

export function seedDemoData(): void {
  if (!isDemoMode()) return
  const count = (db.prepare(`SELECT COUNT(*) AS n FROM players`).get() as { n: number }).n
  if (count > 0) return

  console.log('[seed-demo] 演示模式：导入演示玩家/快照/估算记录/地图轮换')
  const fetchedAt = new Date().toISOString()

  mockPlayers.forEach((p, idx) => {
    const uid = `MOCK-UID-${1000 + idx}`
    const row = createPlayer({
      uid,
      displayName: p.displayName,
      slug: p.slug,
      sourceNote: p.sourceNote,
      isPublic: true
    })

    const changes = mockChanges
      .filter((c) => c.playerSlug === p.slug)
      .sort((a, b) => a.detectedAt.localeCompare(b.detectedAt))

    // 推算累计击杀/伤害，构建快照链
    const totalKillsDelta = changes.reduce((s, c) => s + (c.killsDelta ?? 0), 0)
    let cumKills = p.totalKills - totalKillsDelta
    let cumDamage = 0
    let prevAt: string | null = null

    for (const c of changes) {
      if (c.killsDelta != null) cumKills += c.killsDelta
      if (c.damage != null) cumDamage += c.damage
      insertSnapshot({
        playerId: row.id,
        rank: p.rank,
        rp: c.rpAfter,
        legendKey: c.legendKey,
        kills: cumKills,
        damage: cumDamage > 0 ? cumDamage : null,
        capturedAt: c.detectedAt,
        providerVersion: 'demo',
        qualityFlags: c.qualityFlags
      })
      insertChange({
        playerId: row.id,
        detectedAt: c.detectedAt,
        intervalStartAt: prevAt,
        intervalEndAt: c.detectedAt,
        mode: c.mode,
        legendKey: c.legendKey,
        killsDelta: c.killsDelta,
        damage: c.damage,
        rpDelta: c.rpDelta,
        qualityFlags: c.qualityFlags,
        idempotencyKey: `demo|${row.id}|${c.id}`
      })
      prevAt = c.detectedAt
    }
    // 演示玩家同步时间取最近一次变化时间
    setSyncResult(row.id, 'success', 'normal')
  })

  for (const m of mockMapRotations) {
    upsertRotation({
      mode: m.mode,
      currentMapKey: m.currentMap.key,
      nextMapKey: m.nextMap.key,
      currentStartAt: m.currentStartAt,
      currentEndAt: m.currentEndAt,
      nextStartAt: m.nextStartAt,
      fetchedAt
    })
  }
}

/** 确保存在管理员账号（账号 ADMIN_ACCOUNT，默认 admin；密码 ADMIN_PASSWORD，默认 admin123），scrypt 哈希落库 */
export function ensureAdminUser(): void {
  const account = process.env.ADMIN_ACCOUNT || 'admin'
  const existing = getAdminByAccount(account)
  const configured = process.env.ADMIN_PASSWORD
  if (existing) {
    // 显式配置了 ADMIN_PASSWORD 时，启动即同步为最新值（改 .env 后无需重置数据库）
    if (configured) {
      db.prepare(`UPDATE admin_users SET password_hash = ? WHERE account = ?`).run(
        hashPassword(configured),
        account
      )
    }
    return
  }
  createAdmin(account, hashPassword(configured || 'admin123'))
  console.log(`[seed-plugin] 已创建管理员账号：${account}`)
}

/**
 * 引导绑定玩家（真实模式便捷初始化）：
 * BOOTSTRAP_PLAYERS="identifier:显示名,identifier2:显示名2"
 * identifier 纯数字按 UID；否则按 EA/Origin 名（启动时自动解析为真实 UID 再落库）。
 * 已有同名/同 UID 玩家时校正其绑定标识（EA 名 → 数字 UID），缺失则新建。
 */
export async function ensureBootstrapPlayers(): Promise<void> {
  const raw = process.env.BOOTSTRAP_PLAYERS
  if (!raw) return
  for (const pair of raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const [identifier, displayName] = pair.split(':').map((s) => s.trim())
    if (!identifier) continue
    await upsertBootstrap(identifier, displayName || identifier)
  }
}

async function upsertBootstrap(identifier: string, name: string): Promise<void> {
  // 解析为真实数字 UID（失败则保留原标识兜底）
  const targetUid = (await resolveUid(identifier)) ?? identifier
  const slug = makeSlug(name)

  if (getPlayerByUid(targetUid)) return

  // 按显示名/slug 匹配旧玩家：更新其绑定标识为最新 UID
  const byName = db
    .prepare(`SELECT * FROM players WHERE display_name = ? OR slug = ?`)
    .get(name, slug) as { id: string; uid: string; display_name: string } | undefined
  if (byName) {
    if (byName.uid !== targetUid) {
      db.prepare(`UPDATE players SET uid = ?, source_note = 'EA' WHERE id = ?`).run(targetUid, byName.id)
      console.log(`[seed-plugin] 已更新玩家「${name}」绑定标识：${byName.uid} → ${targetUid}`)
    }
    return
  }

  let finalSlug = slug
  if (db.prepare(`SELECT 1 FROM players WHERE slug = ?`).get(finalSlug)) {
    finalSlug = `${finalSlug}-${Math.random().toString(36).slice(2, 6)}`
  }
  try {
    createPlayer({
      uid: targetUid,
      displayName: name,
      slug: finalSlug,
      sourceNote: 'EA',
      isPublic: true
    })
    console.log(`[seed-plugin] 已绑定引导玩家：${name} (${targetUid})`)
  } catch (err) {
    console.warn(`[seed-plugin] 绑定玩家失败 ${identifier}：${err instanceof Error ? err.message : err}`)
  }
}
