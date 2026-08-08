import { expect, test } from '@playwright/test'

test('public navigation reaches the core pages', async ({ page }) => {
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  for (const path of ['/', '/maps', '/players', '/players/wolkesoallein', '/cards/create', '/cards/invalid']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await expect(page.locator('body')).toBeVisible()
    await expect(page.locator('body')).not.toContainText('Application Error')
  }
  expect(pageErrors).toEqual([])
})
