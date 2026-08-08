import { requireAdmin } from '../../../utils/admin-auth'
import { adminHttpError } from '../../../utils/admin-errors'
import { updateAdminPlayer } from '../../../services/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const slug = getRouterParam(event, 'slug') ?? ''
  const body = await readBody(event)
  try {
    const player = await updateAdminPlayer(slug, body ?? {})
    if (!player) throw new Error('PLAYER_NOT_FOUND')
    return { ok: true, player }
  } catch (error) {
    throw createError(adminHttpError(error))
  }
})
