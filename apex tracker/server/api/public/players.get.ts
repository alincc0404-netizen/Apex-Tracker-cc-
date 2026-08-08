import { getPlayers } from '../../services/public'

export default defineEventHandler((event) => {
  const q = (getQuery(event).q as string | undefined) ?? ''
  return getPlayers(q)
})
