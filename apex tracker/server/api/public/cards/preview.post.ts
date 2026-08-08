import { computeCardPreview, type CardRangeInput } from '../../../services/public'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ slug?: string; range?: CardRangeInput }>(event)
  const { slug, range } = body ?? {}
  if (!slug || !range) {
    throw createError({ statusCode: 400, statusMessage: '参数不完整', data: { code: 'INVALID_PARAMS', message: '请选择玩家与日期范围' } })
  }

  const result = computeCardPreview(slug, range)
  if (!result.ok) {
    if (result.reason === 'player-not-found') {
      throw createError({ statusCode: 404, statusMessage: '玩家不存在', data: { code: 'PLAYER_NOT_FOUND', message: '该玩家尚未由管理员绑定，或已被停用' } })
    }
    if (result.reason === 'empty-range') {
      throw createError({ statusCode: 422, statusMessage: '该日期范围暂无数据', data: { code: 'EMPTY_RANGE', message: '该日期范围内没有估算记录，请更换日期范围' } })
    }
    throw createError({ statusCode: 400, statusMessage: '日期范围无效', data: { code: 'INVALID_RANGE', message: '请检查日期范围' } })
  }
  return result
})
