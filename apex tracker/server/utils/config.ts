/** 运行配置 */

// 启动时加载项目根目录 .env（Node 20.12+ 内置；dev 与构建产物均生效）
try {
  process.loadEnvFile(process.cwd() + '/.env')
} catch {
  /* .env 不存在时忽略 */
}

export const API_KEY = process.env.MOZAMBIQUE_API_KEY || ''

/** 无 API Key 时为演示模式：导入演示数据到 DB，禁用真实轮询 */
export const isDemoMode = (): boolean => !API_KEY

/** 玩家轮询间隔（分钟） */
export const POLL_INTERVAL_MIN = Number(process.env.POLL_INTERVAL_MIN || 4)

/** 地图轮换缓存新鲜度阈值（毫秒） */
export const MAP_STALE_MS = Number(process.env.MAP_STALE_MS || 10 * 60 * 1000)
