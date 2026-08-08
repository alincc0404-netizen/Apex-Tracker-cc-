import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'

const screenshotsRoot = resolve('..', 'artifacts', 'screenshots', 'frontend-refactor-v1.1.0')
const viewports = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 }
]
const publicRoutes = [
  { name: 'home', path: '/' },
  { name: 'maps', path: '/maps' },
  { name: 'players', path: '/players' },
  { name: 'player-detail', path: '/players/wolkesoallein' },
  { name: 'card-create', path: '/cards/create' },
  { name: 'card-error', path: '/cards/invalid' }
]

test('captures the public refactor states at required viewports', async ({ page, request }) => {
  mkdirSync(screenshotsRoot, { recursive: true })
  const playersResponse = await request.get('/api/public/players')
  const playersPayload = await playersResponse.json() as { players?: Array<{ slug: string }> }
  const detailPath = playersPayload.players?.[0]?.slug ? `/players/${playersPayload.players[0].slug}` : '/players/missing'
  const routes = publicRoutes.map((route) => route.name === 'player-detail' ? { ...route, path: detailPath } : route)
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    for (const route of routes) {
      await page.goto(route.path)
      await page.waitForLoadState('networkidle')
      await expect(page.locator('body')).toBeVisible()
      await expect(page.locator('body')).not.toContainText('Application Error')
      await page.screenshot({ path: resolve(screenshotsRoot, `${route.name}-${viewport.name}.png`), fullPage: true })
    }
  }
})
