import { expect, test } from '@playwright/test'

test('admin entry points and public API remain reachable', async ({ page, request }) => {
  for (const path of ['/admin/login', '/admin', '/admin/players', '/admin/maps', '/admin/legends', '/admin/card-templates']) {
    await page.goto(path)
    await expect(page.locator('body')).toBeVisible()
    await expect(page.locator('body')).not.toContainText('Application Error')
  }

  for (const path of ['/api/health', '/api/public/map-rotations', '/api/public/players', '/api/public/card-templates']) {
    expect((await request.get(path)).status()).toBe(200)
  }
  expect((await request.get('/api/admin/players')).status()).toBe(401)
})
