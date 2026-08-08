/**
 * SQLite 在线备份：VACUUM INTO 生成一致性快照（源库可继续读写）。
 * 用法：node scripts/backup-db.mjs [输出目录]
 * 默认输出到 data/backups/，文件名带时间戳。
 */
import { DatabaseSync } from 'node:sqlite'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const dataDir = process.env.DATA_DIR || join(root, 'data')
const src = join(dataDir, 'apex-tracker.db')

if (!existsSync(src)) {
  console.error('数据库不存在：', src)
  process.exit(1)
}

const outDir = process.argv[2] || join(dataDir, 'backups')
mkdirSync(outDir, { recursive: true })

const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const dest = join(outDir, `apex-tracker-${stamp}.db`)

const db = new DatabaseSync(src)
db.exec(`VACUUM INTO '${dest.replace(/'/g, "''")}'`)
db.close()

console.log('已备份到', dest)
