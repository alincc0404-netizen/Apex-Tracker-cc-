import { expect, test } from '@playwright/test'

test('public navigation reaches the core pages', async ({ page, request }) => {
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  const playersResponse = await request.get('/api/public/players')
  const playersPayload = await playersResponse.json() as { players?: Array<{ slug: string }> }
  const detailPath = playersPayload.players?.[0]?.slug ? `/players/${playersPayload.players[0].slug}` : '/players/missing'
  for (const path of ['/', '/maps', '/players', detailPath, '/cards/create', '/cards/invalid']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await expect(page.locator('body')).toBeVisible()
    await expect(page.locator('body')).not.toContainText('Application Error')
  }
  expect(pageErrors).toEqual([])
})
