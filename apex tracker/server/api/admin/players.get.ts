import { requireAdmin } from '../../utils/admin-auth'
import { listAdminPlayers } from '../../services/admin'

export default defineEventHandler((event) => {
  requireAdmin(event)
  return { players: listAdminPlayers() }
})
