import { expect, test } from '@playwright/test'

test('Catalog retries DYE2 after failure and hides the link after disable', async ({ page }) => {
  const plugin = {
    id: 'dye2.reaplugin', version: '0.1.24', loaded: true,
    api: [{ id: 'dashboard', type: 'http' }],
  }
  let visits = 0
  await page.route('**/api/v1/plugins', route => {
    visits++
    if (visits === 1) return route.fulfill({ status: 503 })
    return route.fulfill({ json: [{ ...plugin, loaded: visits === 2 }] })
  })
  const link = page.getByRole('link', { name: /Open DYE2 dashboard/ })
  async function visit() {
    if (visits) {
      await page.evaluate(() => { location.hash = '#/' })
      await expect(page.locator('.catalog-page')).toHaveCount(0)
    }
    const response = page.waitForResponse('**/api/v1/plugins')
    await page.goto('/#/catalog/beans')
    await (await response).finished()
    await expect(page.getByRole('tab', { name: 'Beans' })).toBeVisible()
  }
  await visit()
  await expect(link).toHaveCount(0)
  await visit()
  await expect(link).toHaveAttribute('href', 'http://localhost:8080/api/v1/plugins/dye2.reaplugin/dashboard')
  expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44)
  await visit()
  await expect(link).toHaveCount(0)
  expect(visits).toBe(3)
})
