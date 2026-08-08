import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy

/**
 * 通用 HTTP GET：环境配置了代理时走 curl（沙箱/受限网络），否则用原生 fetch。
 * 返回文本，供 provider 解析 JSON。
 */
export async function httpGet(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 20000
): Promise<{ status: number; text: string }> {
  if (proxy) {
    const tmp = join(tmpdir(), `apex-http-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    const args = [
      '-sS',
      '-L',
      '--max-time',
      String(Math.max(10, Math.round(timeoutMs / 1000))),
      '-o',
      tmp,
      '-w',
      '%{http_code}'
    ]
    for (const [k, v] of Object.entries(headers)) args.push('-H', `${k}: ${v}`)
    args.push(url)
    try {
      const status = execFileSync('curl', args, { encoding: 'utf8', timeout: timeoutMs + 5000 }).trim()
      const text = existsSync(tmp) ? readFileSync(tmp, 'utf8') : ''
      return { status: Number(status) || 0, text }
    } finally {
      try {
        unlinkSync(tmp)
      } catch {
        /* ignore */
      }
    }
  }

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json', ...headers }, signal: ctrl.signal })
    return { status: res.status, text: await res.text() }
  } finally {
    clearTimeout(timer)
  }
}
