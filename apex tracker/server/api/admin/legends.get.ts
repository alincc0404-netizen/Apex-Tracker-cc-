import { requireAdmin } from '../../utils/admin-auth'
import { listLegends } from '../../services/admin'

export default defineEventHandler((event) => {
  requireAdmin(event)
  return { legends: listLegends() }
})
