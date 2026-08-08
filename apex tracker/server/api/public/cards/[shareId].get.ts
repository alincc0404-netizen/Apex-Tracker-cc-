import { getSharedCard } from '../../../services/public'

export default defineEventHandler((event) => {
  const shareId = getRouterParam(event, 'shareId') ?? ''
  const data = getSharedCard(shareId)
  if (!data) {
    throw createError({
      statusCode: 404,
      statusMessage: '卡片不存在',
      data: { code: 'CARD_NOT_FOUND', message: '分享卡片不存在或已失效' }
    })
  }
  return data
})
