import { getChangesBySlugPublic } from '../../../../services/public'

export default defineEventHandler((event) => {
  const slug = getRouterParam(event, 'slug') ?? ''
  const data = getChangesBySlugPublic(slug)
  if (!data) {
    throw createError({
      statusCode: 404,
      statusMessage: '玩家不存在',
      data: { code: 'PLAYER_NOT_FOUND', message: '该玩家尚未由管理员绑定，或已被停用' }
    })
  }
  return data
})
