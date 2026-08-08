import { destroyAdminSession } from '../../../utils/admin-auth'

export default defineEventHandler((event) => {
  destroyAdminSession(event)
  return { ok: true }
})
