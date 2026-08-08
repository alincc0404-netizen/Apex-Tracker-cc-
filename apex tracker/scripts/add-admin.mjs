import { randomBytes, randomUUID, scryptSync } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const input = JSON.parse(readFileSync(0, 'utf8'))
const account = String(input.account ?? '').trim()
const password = String(input.password ?? '')

if (!/^[A-Za-z0-9._-]{3,64}$/.test(account)) {
  throw new Error('INVALID_ACCOUNT')
}
if (password.length < 12) {
  throw new Error('PASSWORD_TOO_SHORT')
}

const dataDir = process.env.DATA_DIR ?? join(process.cwd(), 'data')
const db = new DatabaseSync(join(dataDir, 'apex-tracker.db'))
const existing = db.prepare('SELECT 1 FROM admin_users WHERE account = ?').get(account)
if (existing) {
  db.close()
  throw new Error('ACCOUNT_ALREADY_EXISTS')
}

const salt = randomBytes(16).toString('hex')
const hash = scryptSync(password, salt, 64).toString('hex')

db.prepare(
  "INSERT INTO admin_users (id, account, password_hash, status, created_at) VALUES (?, ?, ?, 'active', ?)"
).run(randomUUID(), account, `${salt}:${hash}`, new Date().toISOString())
db.close()

const response = await fetch('http://127.0.0.1:3000/api/admin/auth/login', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ account, password })
})
const cookie = response.headers.get('set-cookie') ?? ''

if (!response.ok || !cookie.includes('HttpOnly') || !cookie.includes('Secure')) {
  throw new Error(`LOGIN_VERIFICATION_FAILED_${response.status}`)
}

console.log('ADMIN_CREATED_AND_LOGIN_OK')
