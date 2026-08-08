/** Poll active players through the same real sync service used by admin actions. */
import { isDemoMode, POLL_INTERVAL_MIN } from '../utils/config'
import { listPlayers } from '../db/players'
import { syncPlayerNow } from './player-sync'
import { refreshMapRotationIfNeeded } from './maps'

let started = false
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const POLL_MS = Math.max(1, POLL_INTERVAL_MIN) * 60_000
const MAP_MS = 5 * 60_000

export function startPoller(): void {
  if (started) return
  started = true

  if (isDemoMode()) {
    console.log('[poller] demo mode: MOZAMBIQUE_API_KEY is not configured')
    return
  }

  setInterval(() => {
    void runPollCycle()
  }, POLL_MS)
  setInterval(() => {
    void refreshMapRotationIfNeeded()
  }, MAP_MS)
  setTimeout(() => {
    void refreshMapRotationIfNeeded()
  }, 3000)
  setTimeout(() => {
    void runPollCycle()
  }, 8000)

  console.log(`[poller] started: players every ${POLL_INTERVAL_MIN} minutes, maps every 5 minutes`)
}

async function runPollCycle(): Promise<void> {
  const players = listPlayers().filter((player) => player.polling_enabled && player.status === 'active')
  if (!players.length) return
  console.log(`[poller] syncing ${players.length} active players`)
  for (const player of players) {
    try {
      await syncPlayerNow(player.id)
    } catch {
      // The shared service records failed status and preserves the last successful snapshot.
    }
    await sleep(300)
  }
}
