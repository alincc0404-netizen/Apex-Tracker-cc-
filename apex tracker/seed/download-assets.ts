/**
 * seed/download-assets.ts
 * 从 Apex Legends Wiki(Gamepedia) 按页面标题解析主图并下载到 public/assets/。
 * 生成 seed/asset-paths.json 供 seed-import 写库。
 *
 * 用法：npm run seed:assets        （已存在文件自动跳过，可断点续传）
 *       npm run seed:assets -- --force   （强制重新下载）
 *
 * 说明：优先使用 curl（支持 HTTPS_PROXY 环境变量的网络环境）；
 *       curl 不可用时退回全局 fetch。已下载文件按名称跳过。
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const WIKI_API = 'https://apexlegends.fandom.com/api.php'
const UA = 'ApexTracker/1.0 (seed image downloader)'
const root = process.cwd()
const seedDir = join(root, 'seed')

interface Item {
  key: string
  pageTitle?: string
  providerNames: string[]
}

interface AssetPaths {
  maps: Record<string, string>
  legends: Record<string, string>
}

function hasCurl(): boolean {
  try {
    execFileSync('curl', ['--version'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}
const useCurl = hasCurl()

/** 返回 { status, buffer }，带超时。curl 写临时文件避免二进制被状态码污染。 */
async function httpGet(url: string): Promise<{ status: number; buffer: Buffer }> {
  if (useCurl) {
    const tmp = join(tmpdir(), `apex-assets-${Date.now()}-${Math.random().toString(36).slice(2)}`)
    try {
      const status = execFileSync(
        'curl',
        ['-sS', '-L', '--max-time', '25', '-H', `User-Agent: ${UA}`, '-o', tmp, '-w', '%{http_code}', url],
        { encoding: 'utf8', timeout: 30000 }
      ).trim()
      const buffer = existsSync(tmp) ? readFileSync(tmp) : Buffer.alloc(0)
      return { status: Number(status) || 0, buffer }
    } finally {
      try {
        execFileSync('rm', ['-f', tmp], { stdio: 'ignore' })
      } catch {
        /* 忽略清理失败 */
      }
    }
  }

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 25000)
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: ctrl.signal })
    const buffer = Buffer.from(await res.arrayBuffer())
    return { status: res.status, buffer }
  } finally {
    clearTimeout(timer)
  }
}

function extFromUrl(url: string): string {
  const clean = url.split('?')[0]
  const m = clean.match(/\.(png|jpe?g|webp|gif)$/i)
  if (!m) return 'png'
  return m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase()
}

function readItems(rel: string, field: 'maps' | 'legends'): Item[] {
  const data = JSON.parse(readFileSync(join(seedDir, rel), 'utf-8')) as Record<string, Item[]>
  return data[field]
}

async function resolveOriginalImage(pageTitle: string): Promise<string | null> {
  const url = `${WIKI_API}?action=query&titles=${encodeURIComponent(pageTitle)}&prop=pageimages&piprop=original&format=json`
  const { status, buffer } = await httpGet(url)
  if (status !== 200) return null
  try {
    const json = JSON.parse(buffer.toString('utf8')) as {
      query?: { pages?: Record<string, { original?: { source?: string } }> }
    }
    const page = json.query?.pages ? Object.values(json.query.pages)[0] : undefined
    return page?.original?.source ?? null
  } catch {
    return null
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function processItems(items: Item[], kind: 'maps' | 'legends', force: boolean): Promise<Record<string, string>> {
  const outDir = join(root, 'public', 'assets', kind)
  mkdirSync(outDir, { recursive: true })
  const paths: Record<string, string> = {}
  let ok = 0
  let skipped = 0

  for (const item of items) {
    const title = item.pageTitle
    if (!title) {
      console.warn(`  [skip] ${item.key}：无 pageTitle`)
      continue
    }
    const existing = readdirSync(outDir).find((f) => f.startsWith(`${item.key}.`))
    if (existing && !force) {
      paths[item.key] = `/assets/${kind}/${existing}`
      skipped++
      continue
    }
    try {
      const src = await resolveOriginalImage(title)
      if (!src) {
        console.warn(`  [warn] ${item.key}：维基未解析到主图（${title}）`)
        await sleep(150)
        continue
      }
      const ext = extFromUrl(src)
      const filename = `${item.key}.${ext}`
      const { status, buffer } = await httpGet(src)
      if (status !== 200 || buffer.length < 1024) {
        console.warn(`  [warn] ${item.key}：下载失败 (${status})（${src}）`)
        await sleep(150)
        continue
      }
      writeFileSync(join(outDir, filename), buffer)
      paths[item.key] = `/assets/${kind}/${filename}`
      ok++
      console.log(`  [ok]   ${item.key} <- .${ext} (${(buffer.length / 1024).toFixed(0)}KB)`)
    } catch (err) {
      console.warn(`  [err]  ${item.key}：${err instanceof Error ? err.message : err}`)
    }
    await sleep(150) // 对维基保持低频率
  }

  console.log(`[${kind}] 新下载 ${ok}，跳过 ${skipped}，共 ${items.length} 项`)
  return paths
}

async function main() {
  const force = process.argv.includes('--force')
  const maps = readItems('maps.json', 'maps')
  const legends = readItems('legends.json', 'legends')
  console.log(`开始下载图集（curl=${useCurl}）：地图 ${maps.length} 项，英雄 ${legends.length} 项${force ? '（强制）' : ''}`)

  const mapPaths = await processItems(maps, 'maps', force)
  const legendPaths = await processItems(legends, 'legends', force)

  const manifest: AssetPaths = { maps: mapPaths, legends: legendPaths }
  writeFileSync(join(seedDir, 'asset-paths.json'), JSON.stringify(manifest, null, 2))
  console.log('清单已写入 seed/asset-paths.json')
}

main().catch((err) => {
  console.error('图集下载失败：', err)
  process.exit(1)
})
