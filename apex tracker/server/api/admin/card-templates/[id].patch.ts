import { requireAdmin } from '../../../utils/admin-auth'
import { updateAdminTemplate } from '../../../services/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id') ?? ''
  const body = await readBody(event)
  const template = updateAdminTemplate(id, body ?? {})
  if (!template) {
    throw createError({ statusCode: 404, statusMessage: '模板不存在', data: { code: 'TEMPLATE_NOT_FOUND', message: '模板不存在' } })
  }
  return { ok: true, template }
})
