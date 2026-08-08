import { AdminOperationError } from '../types/admin'

export function adminErrorCode(error: unknown): string {
  return error instanceof AdminOperationError
    ? error.code
    : error instanceof Error
      ? error.message
      : 'INTERNAL_ERROR'
}

export function adminHttpError(error: unknown): {
  statusCode: number
  statusMessage: string
  data: { code: string; message: string }
} {
  const code = adminErrorCode(error)
  const messages: Record<string, string> = {
    INVALID_PARAMS: '请求参数无效',
    INVALID_DISPLAY_NAME: '显示名必须为 1–40 个字符',
    INVALID_SOURCE: '来源只能是 Steam 或 EA',
    PLAYER_NOT_FOUND: '玩家不存在',
    DUPLICATE_UID: '该 UID 已绑定其他玩家',
    DUPLICATE_SLUG: '该显示名生成的 slug 已存在',
    DELETE_CONFIRMATION_MISMATCH: '确认名称与玩家显示名不一致',
    DELETE_IN_PROGRESS: '玩家正在同步，暂时不能删除',
    SYNC_IN_PROGRESS: '该玩家正在同步，请稍后重试',
    PROVIDER_RATE_LIMITED: 'Provider 请求过于频繁，请稍后重试',
    PROVIDER_SYNC_FAILED: 'Provider 同步失败，最近成功数据已保留',
    DELETE_FAILED: '删除失败，数据已回滚'
  }
  const statusCode =
    code === 'PLAYER_NOT_FOUND' ? 404 :
      code === 'INVALID_DISPLAY_NAME' || code === 'INVALID_SOURCE' ? 422 :
        code === 'DUPLICATE_UID' || code === 'DUPLICATE_SLUG' || code === 'SYNC_IN_PROGRESS' || code === 'DELETE_IN_PROGRESS' ? 409 :
          code === 'PROVIDER_RATE_LIMITED' ? 429 :
            code === 'PROVIDER_SYNC_FAILED' ? 502 :
              code === 'DELETE_FAILED' ? 500 : 400
  return {
    statusCode,
    statusMessage: messages[code] ?? '后台操作失败',
    data: { code, message: messages[code] ?? '后台操作失败' }
  }
}
