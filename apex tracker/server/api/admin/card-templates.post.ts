import { requireAdmin } from '../../utils/admin-auth'
import { createAdminTemplate } from '../../services/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  try {
    const template = createAdminTemplate(body ?? {})
    return { ok: true, template }
  } catch {
    throw createError({ statusCode: 400, statusMessage: '模板名称必填', data: { code: 'INVALID_PARAMS', message: '模板名称必填' } })
  }
})
