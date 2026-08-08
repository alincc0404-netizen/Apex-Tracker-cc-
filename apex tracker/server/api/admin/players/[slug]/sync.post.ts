import { requireAdmin } from '../../../../utils/admin-auth'
import { adminHttpError } from '../../../../utils/admin-errors'
import { syncAdminPlayer } from '../../../../services/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const slug = getRouterParam(event, 'slug') ?? ''
  try {
    const result = await syncAdminPlayer(slug)
    return { ok: true, ...result }
  } catch (error) {
    throw createError(adminHttpError(error))
  }
})
