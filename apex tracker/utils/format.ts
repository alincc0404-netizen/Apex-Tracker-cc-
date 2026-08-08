/** 前端展示时区（与后端聚合时区一致；后续可由 API 元数据下发） */
export const SITE_TZ = 'Asia/Shanghai'

export function formatDateTime(isoStr: string | null): string {
  if (!isoStr) return '—'
  const d = new Date(isoStr)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: SITE_TZ,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d)
}

export function formatDate(isoStr: string | null): string {
  if (!isoStr) return '—'
  const d = new Date(isoStr)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: SITE_TZ,
    hour12: false,
    month: '2-digit',
    day: '2-digit'
  }).format(d)
}

/** 今天（站点时区）的 YYYY-MM-DD */
export function todayStr(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SITE_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date())
  const m: Record<string, string> = {}
  for (const p of parts) if (p.type !== 'literal') m[p.type] = p.value
  return `${m.year}-${m.month}-${m.day}`
}

/** 「站点时区某天的 00:00」对应的 UTC 毫秒时间戳 */
function zonedTimeToUtc(dateStr: string, timeStr: string, tz: string): number {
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

export function dayStartUtc(dateStr: string): number {
  return zonedTimeToUtc(dateStr, '00:00:00', SITE_TZ)
}
