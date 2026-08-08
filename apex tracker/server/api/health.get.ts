import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { db, dbPath } from '../db'

function countAssets(kind: 'maps' | 'legends'): number {
  const dir = join(process.cwd(), 'public', 'assets', kind)
  if (!existsSync(dir)) return 0
  return readdirSync(dir).filter((f) => !f.startsWith('.')).length
}

export default defineEventHandler(() => {
  const tables = (db.prepare(
    `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name`
  ).all() as { name: string }[]).map((r) => r.name)

  const counts: Record<string, number> = {}
  for (const t of tables) {
    counts[t] = (db.prepare(`SELECT COUNT(*) AS n FROM "${t}"`).get() as { n: number }).n
  }

  const meta = db.prepare(`SELECT value FROM app_meta WHERE key='seed_imported_at'`).get() as
    | { value: string }
    | undefined

  return {
    status: 'ok',
    db: dbPath,
    tables,
    counts,
    assets: { maps: countAssets('maps'), legends: countAssets('legends') },
    seed: { importedAt: meta?.value ?? null }
  }
})
