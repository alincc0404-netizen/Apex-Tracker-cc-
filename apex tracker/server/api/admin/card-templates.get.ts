import { requireAdmin } from '../../utils/admin-auth'
import { listAdminTemplates } from '../../services/admin'

export default defineEventHandler((event) => {
  requireAdmin(event)
  return { templates: listAdminTemplates() }
})
