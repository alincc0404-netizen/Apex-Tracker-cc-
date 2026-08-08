import { expect, test } from '@playwright/test'

test('public navigation reaches the core pages', async ({ page }) => {
  for (const path of ['/', '/maps', '/players', '/cards/create']) {
    await page.goto(path)
    await expect(page.locator('body')).toBeVisible()
    await expect(page.locator('body')).not.toContainText('Application Error')
  }
})
