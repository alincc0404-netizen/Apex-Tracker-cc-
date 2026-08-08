import { requireAdmin } from '../../utils/admin-auth'
import { createAdminPlayer } from '../../services/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  try {
    const result = await createAdminPlayer(body ?? {})
    return { ok: true, ...result }
  } catch (e) {
    const code = e instanceof Error ? e.message : ''
    if (code === 'DUPLICATE_UID') {
      throw createError({ statusCode: 409, statusMessage: '该 UID 已绑定', data: { code: 'DUPLICATE_UID', message: '同一 UID 已存在，请勿重复绑定' } })
    }
    if (code === 'DUPLICATE_SLUG') {
      throw createError({ statusCode: 409, statusMessage: '显示名重复', data: { code: 'DUPLICATE_SLUG', message: '该显示名已存在，请更换' } })
    }
    throw createError({ statusCode: 400, statusMessage: '参数不完整', data: { code: 'INVALID_PARAMS', message: 'UID 与显示名必填' } })
  }
})
