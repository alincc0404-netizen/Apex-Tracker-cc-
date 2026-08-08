/** 站点聚合时区（PRD：卡片日期边界按站点配置时区计算） */
export const AGGREGATION_TZ = process.env.TZ || 'Asia/Shanghai'

/** 将 Provider 常见的 Unix 秒/毫秒或 ISO 时间统一为 UTC ISO 字符串。 */
export function normalizeTimestamp(value: unknown): string | null {
  if (value == null) return null

  const raw = String(value).trim()
  if (!raw) return null

  if (/^\d+(?:\.\d+)?$/.test(raw)) {
    const numeric = Number(raw)
    const milliseconds = numeric < 1_000_000_000_000 ? numeric * 1000 : numeric
    const date = new Date(milliseconds)
    return Number.isNaN(date.getTime()) ? null : date.toISOString()
  }

  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/**
 * 将「某时区下的本地日期时间」转换为 UTC 时间戳（毫秒）。
 * 迭代收敛：guess 的目标墙钟 = targetWall；把 guess 在 tz 中的墙钟当作 UTC 求差修正。
 */
export function zonedTimeToUtc(dateStr: string, timeStr: string, tz: string = AGGREGATION_TZ): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour12: false,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
  const targetWall = Date.parse(`${dateStr}T${timeStr}Z`)
  let guess = targetWall
  for (let i = 0; i < 8; i++) {
    const parts: Record<string, string> = {}
    for (const p of dtf.formatToParts(new Date(guess))) {
      if (p.type !== 'literal') parts[p.type] = p.value
    }
    const observedWall = `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}Z`
    const diff = targetWall - Date.parse(observedWall)
    if (diff === 0) return guess
    guess += diff
  }
  return guess
}

/** 某天（站点时区）的 [start, end) UTC 毫秒区间 */
export function dayBounds(dateStr: string, tz: string = AGGREGATION_TZ): { start: number; end: number } {
  const start = zonedTimeToUtc(dateStr, '00:00:00', tz)
  const end = zonedTimeToUtc(dateStr, '23:59:59', tz) + 1000
  return { start, end }
}

/** 今天（站点时区）的 YYYY-MM-DD */
export function todayInTz(tz: string = AGGREGATION_TZ): string {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
  const parts: Record<string, string> = {}
  for (const p of dtf.formatToParts(new Date())) {
    if (p.type !== 'literal') parts[p.type] = p.value
  }
  return `${parts.year}-${parts.month}-${parts.day}`
}

/** ISO 时间 → 站点时区显示文本（YYYY-MM-DD HH:mm） */
export function formatInTz(iso: string, tz: string = AGGREGATION_TZ): string {
  const dtf = new Intl.DateTimeFormat('zh-CN', {
    timeZone: tz,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
  return dtf.format(new Date(iso))
}
