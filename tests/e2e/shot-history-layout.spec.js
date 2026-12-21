import { test, expect } from '@playwright/test'

async function loadApp(page) {
  await page.goto('/')
  await page.waitForSelector('.status-bar', { timeout: 10000 })
}

async function navigateTo(page, path) {
  await page.evaluate((p) => {
    window.__vueRouter._skipDebounce = true
    return window.__vueRouter.push(p)
  }, path)
  await page.waitForTimeout(500)
}

test.describe('Shot history navigation', () => {
  test('phone: focus lands on the incoming page and actions are at least 44px square', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await loadApp(page)
    await page.evaluate(() => {
      const main = document.getElementById('main-content')
      main.addEventListener('focus', () => {
        main.dataset.historyAtFocus = String(!!main.querySelector('.shot-history'))
      }, { once: true })
      return window.__vueRouter.push('/history')
    })
    const main = page.locator('#main-content')
    await expect(main).toBeFocused()
    await expect(main).toHaveAttribute('data-history-at-focus', 'true')
    const actions = page.locator('.shot-history__row').first().locator('.shot-history__action-btn')
    await expect(actions).toHaveCount(2)
    for (const action of await actions.all()) {
      const box = await action.boundingBox()
      expect(box.width).toBeGreaterThanOrEqual(44)
      expect(box.height).toBeGreaterThanOrEqual(44)
    }
  })

  test('wide viewport: row click navigates to detail page', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 })
    await loadApp(page)
    await navigateTo(page, '/history')
    await page.waitForTimeout(1500)

    // No split layout — list spans the full width
    await expect(page.locator('.shot-history__detail')).toHaveCount(0)

    const firstRow = page.locator('.shot-history__row').first()
    await firstRow.click()
    await page.waitForTimeout(1000)

    await expect(page.locator('.shot-detail')).toBeVisible({ timeout: 5000 })
  })

  test('narrow viewport: row click navigates to detail page', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 800 })
    await loadApp(page)
    await navigateTo(page, '/history')
    await page.waitForTimeout(1500)

    await expect(page.locator('.shot-history__detail')).toHaveCount(0)

    const firstRow = page.locator('.shot-history__row').first()
    await firstRow.click()
    await page.waitForTimeout(1000)

    await expect(page.locator('.shot-detail')).toBeVisible({ timeout: 5000 })
  })
})
