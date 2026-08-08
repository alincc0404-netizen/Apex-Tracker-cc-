/**
 * 轮询调度：setInterval 每 POLL_INTERVAL_MIN 分钟轮询玩家，每 5 分钟刷新地图。
 * 遵守 5 req/s：玩家间串行且间隔 300ms。首次快照仅建基线，不生成记录。
 * 真实模式（配置 API Key）启用；演示模式仅记录提示。
 */
import { isDemoMode, POLL_INTERVAL_MIN } from '../utils/config'
import { listPlayers, setSyncResult } from '../db/players'
import { insertSnapshot, latestSnapshot } from '../db/stats'
import { fetchPlayerSnapshot } from './provider'
import { diffSnapshots } from './diff'
import { refreshMapRotationIfNeeded } from './maps'

let started = false
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const POLL_MS = Math.max(1, POLL_INTERVAL_MIN) * 60_000
const MAP_MS = 5 * 60_000

export function startPoller(): void {
  if (started) return
  started = true

  if (isDemoMode()) {
    console.log('[poller] 演示模式（未配置 MOZAMBIQUE_API_KEY），不启用真实轮询')
    return
  }

  setInterval(() => {
    void runPollCycle()
  }, POLL_MS)
  setInterval(() => {
    void refreshMapRotationIfNeeded()
  }, MAP_MS)
  // 启动后尽快先跑一次，避免首次等待整个间隔
  setTimeout(() => {
    void refreshMapRotationIfNeeded()
  }, 3000)
  setTimeout(() => {
    void runPollCycle()
  }, 8000)

  console.log(`[poller] 已启动：玩家每 ${POLL_INTERVAL_MIN} 分钟轮询，地图每 5 分钟刷新`)
}

async function runPollCycle(): Promise<void> {
  const players = listPlayers().filter((p) => p.polling_enabled && p.status === 'active')
  if (!players.length) return
  console.log(`[poller] 开始轮询 ${players.length} 名玩家`)
  for (const p of players) {
    await pollOne(p.id, p.uid)
    await sleep(300)
  }
}

async function pollOne(playerId: string, uid: string): Promise<void> {
  const res = await fetchPlayerSnapshot(uid)
  if (!res.ok) {
    setSyncResult(playerId, 'failed', 'delayed')
    console.warn(`[poller] ${playerId}（${uid}）同步失败：${res.error.message}`)
    return
  }

  const prev = latestSnapshot(playerId)
  insertSnapshot({
    playerId,
    rank: res.data.rankName,
    rp: res.data.rp,
    legendKey: res.data.legendKey,
    kills: res.data.kills,
    damage: res.data.damage,
    capturedAt: res.data.capturedAt,
    providerVersion: res.data.providerVersion,
    qualityFlags: res.data.qualityFlags
  })

  // 首次快照只建立基线；后续与最近一次快照比较
  if (prev) {
    const cur = latestSnapshot(playerId)
    if (cur) diffSnapshots(prev, cur, playerId)
  }

  setSyncResult(playerId, 'success', 'normal')
}
