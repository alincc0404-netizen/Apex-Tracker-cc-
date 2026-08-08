import type { CardPreview, CardSummary, CardTemplate, PublicPlayer } from '~/types/api'
import type { CardFieldVisibility } from '~/utils/card-display'
import { buildCardDisplayModel } from '~/utils/card-display'

export interface CanvasCardInput {
  player: PublicPlayer
  range: CardPreview['range']
  summary: CardSummary
  template: CardTemplate
  visibility?: Partial<CardFieldVisibility>
}

function hexWithAlpha(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '')
  const full = normalized.length === 3 ? normalized.split('').map((char) => char + char).join('') : normalized
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = src
  })
}

function drawImageCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.width, height / image.height)
  const drawWidth = image.width * scale
  const drawHeight = image.height * scale
  ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight)
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + width, y, x + width, y + height, radius)
  ctx.arcTo(x + width, y + height, x, y + height, radius)
  ctx.arcTo(x, y + height, x, y, radius)
  ctx.arcTo(x, y, x + width, y, radius)
  ctx.closePath()
}

export interface RenderedCard { canvas: HTMLCanvasElement; width: number; height: number }

export async function renderCardToCanvas(input: CanvasCardInput): Promise<RenderedCard> {
  await document.fonts?.ready
  const { template, player, range, summary } = input
  const model = buildCardDisplayModel({ player, range, summary, template, visibility: input.visibility })
  const portrait = template.aspectRatio === '9:16'
  const width = 1080
  const height = portrait ? 1920 : 1350
  const pad = 60
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unsupported')

  const colors = template.colors
  const sans = "'PingFang SC','Microsoft YaHei','Noto Sans CJK SC',system-ui,sans-serif"
  const mono = "'JetBrains Mono',ui-monospace,'Cascadia Code',Consolas,monospace"
  const gradient = ctx.createLinearGradient(0, 0, width * .4, height)
  gradient.addColorStop(0, hexWithAlpha(colors.accent, .16))
  gradient.addColorStop(.45, '#17212b')
  gradient.addColorStop(1, '#0a0f16')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  const text = (value: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left') => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(value, x, y)
  }
  const drawStat = (x: number, y: number, w: number, h: number, label: string, value: string, accent = false) => {
    ctx.fillStyle = 'rgba(0,0,0,.35)'
    roundRect(ctx, x, y, w, h, 18)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.08)'
    ctx.lineWidth = 1
    roundRect(ctx, x, y, w, h, 18)
    ctx.stroke()
    text(label, x + 20, y + 40, `400 22px ${sans}`, colors.secondaryText)
    text(value, x + 20, y + 92, `800 44px ${mono}`, accent ? colors.accent : colors.primaryText)
  }

  text('APEX · TRACKER', pad, pad + 30, `700 24px ${sans}`, colors.secondaryText)
  text(model.playerName, pad, pad + 108, `800 58px ${sans}`, colors.primaryText)
  if (model.visibility.rank) text(model.rankLabel, pad, pad + 152, `400 28px ${sans}`, colors.secondaryText)
  text(model.rangeLabel, width - pad, pad + 30, `400 26px ${sans}`, colors.secondaryText, 'right')

  const bodyTop = pad + 200
  const footerY = height - 40
  const imageFallback = (x: number, y: number, w: number, h: number, label: string) => {
    ctx.fillStyle = '#17212b'
    ctx.fillRect(x, y, w, h)
    text(label, x + w / 2, y + h / 2, `400 28px ${sans}`, colors.secondaryText, 'center')
  }

  if (template.layoutPreset === 'hero-focus') {
    const imageWidth = portrait ? width - pad * 2 : 400
    const imageHeight = portrait ? 560 : height - bodyTop - 200
    const hero = model.visibility.legends ? model.legends[0] : null
    const image = hero ? await loadImage(hero.image) : null
    ctx.save()
    roundRect(ctx, pad, bodyTop, imageWidth, imageHeight, 24)
    ctx.clip()
    if (image) drawImageCover(ctx, image, pad, bodyTop, imageWidth, imageHeight)
    else imageFallback(pad, bodyTop, imageWidth, imageHeight, hero?.nameZh ?? '暂无英雄数据')
    ctx.restore()

    const statsX = portrait ? pad : pad + imageWidth + 40
    const statsWidth = portrait ? width - pad * 2 : width - statsX - pad
    const cells: Array<[string, string, boolean]> = [['RP 变化', model.rpDeltaLabel, true]]
    if (model.visibility.kills) cells.push(['估算击杀', model.totalKillsLabel, false])
    if (model.visibility.damage) cells.push(['估算伤害', model.totalDamageLabel, false])
    cells.push(['变化记录', model.changeCountLabel, false])
    const columns = 2
    const cellWidth = (statsWidth - 24) / columns
    const cellHeight = portrait ? 190 : 240
    cells.forEach((cell, index) => {
      const x = statsX + (index % columns) * (cellWidth + 24)
      const y = bodyTop + Math.floor(index / columns) * (cellHeight + 24)
      drawStat(x, y, cellWidth, cellHeight, cell[0], cell[1], cell[2])
    })
  } else if (template.layoutPreset === 'rank-focus') {
    text(model.rpDeltaLabel, width / 2, bodyTop + 220, `900 150px ${mono}`, colors.accent, 'center')
    text(`${model.rankLabel} · ${model.currentRpLabel} RP`, width / 2, bodyTop + 280, `400 34px ${sans}`, colors.secondaryText, 'center')
    const cells: Array<[string, string, boolean]> = []
    if (model.visibility.kills) cells.push(['估算击杀', model.totalKillsLabel, false])
    if (model.visibility.damage) cells.push(['估算伤害', model.totalDamageLabel, false])
    const cellWidth = 320
    const cellHeight = 220
    const totalWidth = cellWidth * Math.max(cells.length, 1) + 30 * Math.max(cells.length - 1, 0)
    cells.forEach((cell, index) => drawStat(width / 2 - totalWidth / 2 + index * (cellWidth + 30), bodyTop + 420, cellWidth, cellHeight, cell[0], cell[1], cell[2]))
  } else {
    const legends = model.visibility.legends ? model.legends : []
    const gridWidth = width - pad * 2
    const count = Math.max(legends.length, 1)
    const columns = portrait ? 2 : Math.min(count, 3)
    const gap = 24
    const cellWidth = (gridWidth - gap * (columns - 1)) / columns
    const cellHeight = portrait ? 300 : 380
    const rows = Math.ceil(count / columns)
    const gridTop = bodyTop + 40
    const images = await Promise.all(legends.map((legend) => loadImage(legend.image)))
    if (!legends.length) imageFallback(pad, gridTop, cellWidth, cellHeight, '暂无英雄数据')
    legends.forEach((legend, index) => {
      const x = pad + (index % columns) * (cellWidth + gap)
      const y = gridTop + Math.floor(index / columns) * (cellHeight + gap)
      ctx.save()
      roundRect(ctx, x, y, cellWidth, cellHeight, 20)
      ctx.clip()
      if (images[index]) drawImageCover(ctx, images[index]!, x, y, cellWidth, cellHeight)
      else imageFallback(x, y, cellWidth, cellHeight, legend.nameZh)
      ctx.restore()
      text(legend.nameZh, x + 12, y + cellHeight - 16, `500 24px ${sans}`, colors.primaryText)
    })
    const stats: Array<[string, string, boolean]> = [['RP 变化', model.rpDeltaLabel, true]]
    if (model.visibility.kills) stats.push(['估算击杀', model.totalKillsLabel, false])
    if (model.visibility.damage) stats.push(['估算伤害', model.totalDamageLabel, false])
    const statWidth = (width - pad * 2 - 48) / Math.max(stats.length, 1)
    const statsY = gridTop + rows * (cellHeight + gap) + 20
    stats.forEach((stat, index) => drawStat(pad + index * (statWidth + 24), statsY, statWidth, 200, stat[0], stat[1], stat[2]))
  }

  text('ApexTracker · API 快照差异估算，非官方单局记录', width / 2, footerY, `400 22px ${sans}`, colors.secondaryText, 'center')
  ctx.strokeStyle = 'rgba(255,255,255,.08)'
  ctx.beginPath()
  ctx.moveTo(width * .2, footerY - 36)
  ctx.lineTo(width * .8, footerY - 36)
  ctx.stroke()
  return { canvas, width, height }
}

export async function downloadCardPng(input: CanvasCardInput, filename = 'apex-card.png'): Promise<void> {
  const { canvas } = await renderCardToCanvas(input)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('PNG 生成失败')
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
