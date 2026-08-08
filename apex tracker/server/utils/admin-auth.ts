import { randomUUID } from 'node:crypto'

/**
 * M2 Mock 管理端会话：内存 Set + HttpOnly Cookie。
 * M3 接入真实管理员用户（密码哈希）后，会话可落库/升级为签名 Cookie。
 */
const sessions = new Set<string>()
export const SESSION_COOKIE = 'admin_session'

export function createAdminSession(event: any): void {
  const token = randomUUID()
  sessions.add(token)
  setCookie(event, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  })
}

export function isAdminAuthed(event: any): boolean {
  const token = getCookie(event, SESSION_COOKIE)
  return !!token && sessions.has(token)
}

export function requireAdmin(event: any): void {
  if (!isAdminAuthed(event)) {
    throw createError({
      statusCode: 401,
      statusMessage: '未登录',
      data: { code: 'UNAUTHORIZED', message: '请先登录后台' }
    })
  }
}

export function destroyAdminSession(event: any): void {
  const token = getCookie(event, SESSION_COOKIE)
  if (token) sessions.delete(token)
  deleteCookie(event, SESSION_COOKIE)
}

/** 由显示名生成 slug：优先 ASCII 化，否则用时间戳后缀 */
export function makeSlug(name: string): string {
  const ascii = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return ascii || `p${Date.now().toString(36)}`
}

export const iso = (ms: number) => new Date(ms).toISOString()
