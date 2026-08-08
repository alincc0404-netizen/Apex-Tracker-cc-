import { requireAdmin } from '../../../utils/admin-auth'
import { adminHttpError } from '../../../utils/admin-errors'
import { deleteAdminPlayer } from '../../../services/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const slug = getRouterParam(event, 'slug') ?? ''
  const body = await readBody<{ confirmDisplayName?: unknown }>(event)
  try {
    if (typeof body?.confirmDisplayName !== 'string') throw new Error('INVALID_PARAMS')
    return { ok: true, deleted: deleteAdminPlayer(slug, body.confirmDisplayName) }
  } catch (error) {
    throw createError(adminHttpError(error))
  }
})
