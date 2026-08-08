import { isAdminAuthed } from '../../../utils/admin-auth'

export default defineEventHandler((event) => {
  if (!isAdminAuthed(event)) {
    throw createError({
      statusCode: 401,
      statusMessage: '未登录',
      data: { code: 'UNAUTHORIZED', message: '请先登录后台' }
    })
  }
  return { authed: true, account: 'admin' }
})
