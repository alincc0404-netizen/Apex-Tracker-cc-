import { DatabaseSync } from 'node:sqlite'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createSchema } from './schema'

const dataDir = process.env.DATA_DIR ?? join(process.cwd(), 'data')
if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true })
}

export const dbPath = join(dataDir, 'apex-tracker.db')
export const db = new DatabaseSync(dbPath)

db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')

createSchema(db)

export type DB = typeof db
