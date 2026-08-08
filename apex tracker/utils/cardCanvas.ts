import type { CardPreview, CardSummary, CardTemplate, PublicPlayer } from '~/types/api'

export interface CanvasCardInput {
  player: PublicPlayer
  range: CardPreview['range']
  summary: CardSummary
  template: CardTemplate
}

function hexWithAlpha(hex: string, alpha: number): string {
  const m = hex.replace('#', '')
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/** 将图片按 cover 方式绘制进目标区域 */
function drawImageCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.width, h / img.height)
  const dw = img.width * scale
  const dh = img.height * scale
  const dx = x + (w - dw) / 2
  const dy = y + (h - dh) / 2
  ctx.drawImage(img, dx, dy, dw, dh)
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export interface RenderedCard {
  canvas: HTMLCanvasElement
  width: number
  height: number
}

/** 依据模板渲染卡片到 canvas（1080×1350 或 1080×1920），供下载 PNG 使用 */
export async function renderCardToCanvas(input: CanvasCardInput): Promise<RenderedCard> {
  await document.fonts?.ready

  const { template, player, range, summary } = input
  const portrait = template.aspectRatio === '9:16'
  const W = 1080
  const H = portrait ? 1920 : 1350
  const PAD = 60

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unsupported')

  const c = template.colors
  const sans = "'PingFang SC','Microsoft YaHei','Noto Sans CJK SC',system-ui,sans-serif"
  const mono = "'JetBrains Mono',ui-monospace,'Cascadia Code',Consolas,monospace"

  // 背景
  const grad = ctx.createLinearGradient(0, 0, W * 0.4, H)
  grad.addColorStop(0, hexWithAlpha(c.accent, 0.16))
  grad.addColorStop(0.45, '#17212b')
  grad.addColorStop(1, '#0a0f16')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)

  const text = (str: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left') => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(str, x, y)
  }

  // 头部
  text('APEX · TRACKER', PAD, PAD + 30, `700 24px ${sans}`, c.secondaryText)
  text(player.displayName, PAD, PAD + 108, `800 58px ${sans}`, c.primaryText)
  text(player.rank ?? '未定级', PAD, PAD + 152, `400 28px ${sans}`, c.secondaryText)

  const rangeLabel =
    range.startLabel === range.endLabel ? range.startLabel : `${range.startLabel} ~ ${range.endLabel}`
  text(rangeLabel, W - PAD, PAD + 30, `400 26px ${sans}`, c.secondaryText, 'right')

  const fmt = (v: number | null) => (v == null ? '暂无数据' : v.toLocaleString())
  const fmtRp = (v: number | null) => (v == null ? '暂无数据' : v > 0 ? `+${v}` : `${v}`)

  const drawStat = (x: number, y: number, w: number, h: number, label: string, value: string, accent: boolean) => {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    roundRect(ctx, x, y, w, h, 18)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'
    ctx.lineWidth = 1
    roundRect(ctx, x, y, w, h, 18)
    ctx.stroke()
    text(label, x + 20, y + 40, `400 22px ${sans}`, c.secondaryText)
    text(value, x + 20, y + 92, `800 44px ${mono}`, accent ? c.accent : c.primaryText)
  }

  const bodyTop = PAD + 200
  const footerText = 'ApexTracker · 数据为 API 快照差异估算，非官方单局记录'
  const footerY = H - 40

  if (template.layoutPreset === 'hero-focus') {
    const imgW = portrait ? W - PAD * 2 : 400
    const imgH = portrait ? 560 : H - bodyTop - 200
    const imgX = PAD
    const imgY = bodyTop
    const heroImg = summary.legends[0]
    const img = heroImg?.image ? await loadImage(heroImg.image) : null
    ctx.save()
    roundRect(ctx, imgX, imgY, imgW, imgH, 24)
    ctx.clip()
    if (img) {
      drawImageCover(ctx, img, imgX, imgY, imgW, imgH)
    } else {
      ctx.fillStyle = '#17212b'
      ctx.fillRect(imgX, imgY, imgW, imgH)
      text(heroImg?.nameZh ?? '未知英雄', imgX + imgW / 2, imgY + imgH / 2, `400 28px ${sans}`, c.secondaryText, 'center')
    }
    ctx.restore()

    const statsX = portrait ? PAD : imgX + imgW + 40
    const statsW = portrait ? W - PAD * 2 : W - statsX - PAD
    const cellW = (statsW - 24) / 2
    const cellH = portrait ? 190 : 240
    const cellGap = 24
    const stats: [string, string, boolean][] = [
      ['RP 变化', fmtRp(summary.rpDelta), true],
      ['总击杀', fmt(summary.totalKills), false],
      ['总伤害', fmt(summary.totalDamage), false],
      ['估算记录', String(summary.changeCount), false]
    ]
    stats.forEach((s, i) => {
      const col = i % 2
      const row = Math.floor(i / 2)
      const x = statsX + col * (cellW + cellGap)
      const y = bodyTop + row * (cellH + cellGap)
      drawStat(x, y, cellW, cellH, s[0], s[1], s[2])
    })
  } else if (template.layoutPreset === 'rank-focus') {
    text(fmtRp(summary.rpDelta), W / 2, bodyTop + 220, `900 150px ${mono}`, c.accent, 'center')
    text(`${player.rank ?? '未定级'} · ${player.rp != null ? player.rp.toLocaleString() : '暂无数据'} RP`, W / 2, bodyTop + 280, `400 34px ${sans}`, c.secondaryText, 'center')
    const stats: [string, string, boolean][] = [
      ['总击杀', fmt(summary.totalKills), false],
      ['总伤害', fmt(summary.totalDamage), false]
    ]
    const cellW = 320
    const cellH = 220
    const totalW = cellW * 2 + 30
    stats.forEach((s, i) => {
      drawStat(W / 2 - totalW / 2 + i * (cellW + 30), bodyTop + 420, cellW, cellH, s[0], s[1], s[2])
    })
  } else {
    // squad-grid
    const gridW = W - PAD * 2
    const n = Math.max(summary.legends.length, 1)
    const cols = portrait ? 2 : Math.min(n, 3)
    const gap = 24
    const cellW = (gridW - gap * (cols - 1)) / cols
    const cellH = portrait ? 300 : 380
    const rows = Math.ceil(n / cols)
    const gridTop = bodyTop + (portrait ? 40 : 40)
    summary.legends.forEach((lg, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = PAD + col * (cellW + gap)
      const y = gridTop + row * (cellH + gap)
      loadImage(lg.image ?? '').then((img) => {
        ctx.save()
        roundRect(ctx, x, y, cellW, cellH, 20)
        ctx.clip()
        if (img) {
          drawImageCover(ctx, img, x, y, cellW, cellH)
        } else {
          ctx.fillStyle = '#17212b'
          ctx.fillRect(x, y, cellW, cellH)
          text(lg.nameZh, x + cellW / 2, y + cellH / 2, `400 26px ${sans}`, c.secondaryText, 'center')
        }
        ctx.restore()
        text(lg.nameZh, x + 12, y + cellH - 16, `500 24px ${sans}`, c.primaryText)
      })
    })
    const statsY = gridTop + rows * (cellH + gap) + 20
    const stats: [string, string, boolean][] = [
      ['RP 变化', fmtRp(summary.rpDelta), true],
      ['总击杀', fmt(summary.totalKills), false],
      ['总伤害', fmt(summary.totalDamage), false]
    ]
    const cellW2 = (W - PAD * 2 - 48) / 3
    stats.forEach((s, i) => {
      drawStat(PAD + i * (cellW2 + 24), statsY, cellW2, 200, s[0], s[1], s[2])
    })
  }

  // 底部
  text(footerText, W / 2, footerY, `400 22px ${sans}`, c.secondaryText, 'center')
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(W * 0.2, footerY - 36)
  ctx.lineTo(W * 0.8, footerY - 36)
  ctx.stroke()

  return { canvas, width: W, height: H }
}

/** 渲染并触发浏览器下载 PNG */
export async function downloadCardPng(input: CanvasCardInput, filename = 'apex-card.png'): Promise<void> {
  const { canvas } = await renderCardToCanvas(input)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('PNG 生成失败')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
