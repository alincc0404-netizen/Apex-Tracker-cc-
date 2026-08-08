import { randomUUID } from 'node:crypto'
import { db } from './index'

export interface AdminRow {
  id: string
  account: string
  password_hash: string
  status: string
  last_login_at: string | null
  created_at: string
}

export function getAdminByAccount(account: string): AdminRow | undefined {
  return db.prepare(`SELECT * FROM admin_users WHERE account = ?`).get(account) as AdminRow | undefined
}

export function createAdmin(account: string, passwordHash: string): AdminRow {
  const id = randomUUID()
  db.prepare(`INSERT INTO admin_users (id, account, password_hash, status, created_at) VALUES (?, ?, ?, 'active', ?)`).run(
    id,
    account,
    passwordHash,
    new Date().toISOString()
  )
  return getAdminByAccount(account)!
}

export function touchLogin(account: string): void {
  db.prepare(`UPDATE admin_users SET last_login_at = ? WHERE account = ?`).run(new Date().toISOString(), account)
}
