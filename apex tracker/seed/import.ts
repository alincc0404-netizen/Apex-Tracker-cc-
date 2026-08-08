/**
 * seed/import.ts —— CLI 手动重跑种子导入（upsert）。
 * 用法：npm run seed:db   （或完整流程：npm run seed）
 */
import { runSeedImport } from '../server/services/seed-import'

const result = runSeedImport()
console.log(
  `[seed] 导入完成：地图 ${result.maps}，英雄 ${result.legends}，模板 ${result.templates}，时间 ${result.importedAt}`
)
