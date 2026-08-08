import { requireAdmin } from '../../../utils/admin-auth'
import { updateAdminPlayer } from '../../../services/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const slug = getRouterParam(event, 'slug') ?? ''
  const body = await readBody(event)
  const player = updateAdminPlayer(slug, body ?? {})
  if (!player) {
    throw createError({ statusCode: 404, statusMessage: '玩家不存在', data: { code: 'PLAYER_NOT_FOUND', message: '玩家不存在' } })
  }
  return { ok: true, player }
})
