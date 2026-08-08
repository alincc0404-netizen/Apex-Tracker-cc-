import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

/** 生成 `salt:hash` 格式的 scrypt 密码哈希 */
export function hashPassword(pw: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(pw, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

/** 校验密码是否匹配存储的 `salt:hash` */
export function verifyPassword(pw: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  try {
    const test = scryptSync(pw, salt, 64)
    const expected = Buffer.from(hash, 'hex')
    return test.length === expected.length && timingSafeEqual(test, expected)
  } catch {
    return false
  }
}
