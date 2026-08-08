import type { DatabaseSync } from 'node:sqlite'

/**
 * SQLite 数据模型（对应实施计划 §3）
 * 命名：库内 snake_case，API 层 camelCase。
 */
export function createSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS players (
      id               TEXT PRIMARY KEY,
      uid              TEXT NOT NULL,
      platform         TEXT NOT NULL DEFAULT 'PC',
      display_name     TEXT NOT NULL,
      slug             TEXT NOT NULL UNIQUE,
      source_note      TEXT,
      is_public        INTEGER NOT NULL DEFAULT 0,
      polling_enabled  INTEGER NOT NULL DEFAULT 1,
      status           TEXT NOT NULL DEFAULT 'active',
      last_synced_at   TEXT,
      last_result      TEXT NOT NULL DEFAULT 'pending',
      data_status      TEXT NOT NULL DEFAULT 'normal',
      created_at       TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS player_snapshots (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      player_id        TEXT NOT NULL REFERENCES players(id),
      rank             TEXT,
      rp               INTEGER,
      legend_key       TEXT,
      kills_tracker    INTEGER,
      damage_tracker   INTEGER,
      captured_at      TEXT NOT NULL,
      provider_version TEXT,
      quality_flags    TEXT,
      created_at       TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_snapshots_player ON player_snapshots(player_id, captured_at DESC);

    CREATE TABLE IF NOT EXISTS estimated_stat_changes (
      id               TEXT PRIMARY KEY,
      player_id        TEXT NOT NULL REFERENCES players(id),
      source           TEXT NOT NULL DEFAULT 'estimated',
      detected_at      TEXT NOT NULL,
      interval_start_at TEXT,
      interval_end_at  TEXT,
      mode             TEXT,
      legend_key       TEXT,
      kills_delta      INTEGER,
      damage           INTEGER,
      rp_delta         INTEGER,
      quality_flags    TEXT,
      idempotency_key  TEXT NOT NULL UNIQUE,
      created_at       TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_changes_player ON estimated_stat_changes(player_id, detected_at DESC);

    CREATE TABLE IF NOT EXISTS map_rotations (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      mode             TEXT NOT NULL UNIQUE,
      current_map_key  TEXT,
      next_map_key     TEXT,
      current_start_at TEXT,
      current_end_at   TEXT,
      next_start_at    TEXT,
      fetched_at       TEXT
    );

    CREATE TABLE IF NOT EXISTS map_assets (
      map_key           TEXT PRIMARY KEY,
      provider_aliases  TEXT NOT NULL DEFAULT '[]',
      page_title        TEXT,
      official_zh_cn_name TEXT,
      fallback_name     TEXT,
      image_path        TEXT,
      thumbnail_path    TEXT,
      updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS legend_assets (
      legend_key        TEXT PRIMARY KEY,
      provider_aliases  TEXT NOT NULL DEFAULT '[]',
      page_title        TEXT,
      official_zh_cn_name TEXT,
      portrait_path     TEXT,
      avatar_path       TEXT,
      updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS card_templates (
      id               TEXT PRIMARY KEY,
      name             TEXT NOT NULL,
      layout_preset    TEXT NOT NULL,
      aspect_ratio     TEXT NOT NULL DEFAULT '4:5',
      background_url   TEXT,
      colors           TEXT NOT NULL DEFAULT '{}',
      status           TEXT NOT NULL DEFAULT 'enabled',
      sort_order       INTEGER NOT NULL DEFAULT 0,
      is_default       INTEGER NOT NULL DEFAULT 0,
      created_at       TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS generated_cards (
      share_id         TEXT PRIMARY KEY,
      player_id        TEXT,
      range_start      TEXT,
      range_end        TEXT,
      snapshot_json    TEXT,
      template_snapshot TEXT,
      created_at       TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id               TEXT PRIMARY KEY,
      account          TEXT NOT NULL UNIQUE,
      password_hash    TEXT NOT NULL,
      status           TEXT NOT NULL DEFAULT 'active',
      last_login_at    TEXT,
      created_at       TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key            TEXT PRIMARY KEY,
      value          TEXT,
      updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)

  migrate(db)
}

/**
 * 轻量迁移：为已存在的库补充缺失列。
 * （开发期数据库可由 npm run seed 重建，这里兜底避免旧库报错）
 */
function migrate(db: DatabaseSync): void {
  const ensureColumn = (table: string, column: string, ddl: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]
    if (!cols.some((c) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`)
    }
  }
  ensureColumn('players', 'last_synced_at', 'TEXT')
  ensureColumn('players', 'last_result', "TEXT NOT NULL DEFAULT 'pending'")
  ensureColumn('players', 'data_status', "TEXT NOT NULL DEFAULT 'normal'")
  ensureColumn('map_rotations', 'next_start_at', 'TEXT')
}
