import { requireAdmin } from '../../utils/admin-auth'
import { adminHttpError } from '../../utils/admin-errors'
import { createAdminPlayer } from '../../services/admin'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  try {
    return { ok: true, ...(await createAdminPlayer(body ?? {})) }
  } catch (error) {
    throw createError(adminHttpError(error))
  }
})
