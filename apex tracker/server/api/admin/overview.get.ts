import { requireAdmin } from '../../utils/admin-auth'
import { getAdminOverview } from '../../services/admin'

export default defineEventHandler((event) => {
  requireAdmin(event)
  return getAdminOverview()
})
