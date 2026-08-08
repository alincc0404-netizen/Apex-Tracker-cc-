import { createCard, type CardRangeInput } from '../../services/public'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ slug?: string; range?: CardRangeInput; templateId?: string }>(event)
  const { slug, range, templateId } = body ?? {}
  if (!slug || !range) {
    throw createError({ statusCode: 400, statusMessage: '参数不完整', data: { code: 'INVALID_PARAMS', message: '请选择玩家与日期范围' } })
  }

  const result = createCard(slug, range, templateId ?? '')
  if (!result.ok) {
    if (result.reason === 'player-not-found') {
      throw createError({ statusCode: 404, statusMessage: '玩家不存在', data: { code: 'PLAYER_NOT_FOUND', message: '该玩家尚未由管理员绑定，或已被停用' } })
    }
    if (result.reason === 'empty-range') {
      throw createError({ statusCode: 422, statusMessage: '该日期范围暂无数据', data: { code: 'EMPTY_RANGE', message: '该日期范围内没有估算记录，请更换日期范围' } })
    }
    if (result.reason === 'no-template') {
      throw createError({ statusCode: 400, statusMessage: '暂无可用模板', data: { code: 'NO_TEMPLATE', message: '当前没有启用的卡片模板，请在后台启用一个模板' } })
    }
    throw createError({ statusCode: 400, statusMessage: '日期范围无效', data: { code: 'INVALID_RANGE', message: '请检查日期范围' } })
  }
  return { shareId: result.shareId }
})
