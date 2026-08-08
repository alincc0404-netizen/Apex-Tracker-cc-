import { createAdminSession } from '../../../utils/admin-auth'
import { getAdminByAccount, touchLogin } from '../../../db/admin'
import { verifyPassword } from '../../../utils/password'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ account?: string; password?: string }>(event)
  const admin = body?.account ? getAdminByAccount(String(body.account)) : undefined
  if (admin && admin.status === 'active' && verifyPassword(String(body.password ?? ''), admin.password_hash)) {
    createAdminSession(event)
    touchLogin(admin.account)
    return { ok: true, account: admin.account }
  }
  throw createError({
    statusCode: 401,
    statusMessage: '账号或密码错误',
    data: { code: 'BAD_CREDENTIALS', message: '账号或密码错误' }
  })
})
