/**
 * 首启插件：
 * 1) 空库时从 seed/*.json 导入资产与模板；
 * 2) 演示模式（无 API Key）导入演示玩家/快照/记录/轮换；
 * 3) 确保管理员账号存在；
 * 4) 启动轮询（真实模式）。
 */
import { hasSeedData, runSeedImport } from '../services/seed-import'
import { ensureAdminUser, ensureBootstrapPlayers, seedDemoData } from '../services/seed-demo'
import { startPoller } from '../services/poller'

export default defineNitroPlugin(async () => {
  try {
    const hadSeedData = hasSeedData()
    const r = runSeedImport()
    console.log(`[seed-plugin] ${hadSeedData ? '已更新' : '首次启动导入完成'}：地图 ${r.maps}，英雄 ${r.legends}，模板 ${r.templates}`)
  } catch (err) {
    console.error('[seed-plugin] 种子导入失败：', err)
  }

  try {
    seedDemoData()
    ensureAdminUser()
    await ensureBootstrapPlayers()
  } catch (err) {
    console.error('[seed-plugin] 演示数据/管理员/引导玩家初始化失败：', err)
  }

  startPoller()
})
