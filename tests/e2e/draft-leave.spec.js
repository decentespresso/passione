import { test, expect } from '@playwright/test'

for (const profile of [true, false]) {
  test(`${profile ? 'profile fork' : 'shot review'}: failed Save & Leave preserves draft until retry`, async ({ page }) => {
    await page.goto(profile ? '/#/advanced-editor/profile-test1234567890abcdef' : '/#/shot-review/shot-2026-02-13-100000')
    if (profile) await page.locator('[aria-label="Frame duration"] [aria-label="Increase value"]').first().click()
    else await page.locator('.review-page__textarea').fill('Still here')
    const url = page.url()
    let writes = 0
    await page.route(profile ? '**/api/v1/profiles' : '**/api/v1/shots/*', route => {
      if (route.request().method() === 'GET') return route.continue()
      if (++writes === 1) return route.fulfill({ status: 503 })
      return route.continue()
    })
    await page.locator('.bottom-bar__home').click()
    await page.getByText('Save & Leave', { exact: true }).click()
    await expect(page.getByText(/Not saved\. Retry/)).toBeVisible()
    await expect(page).toHaveURL(url)
    if (profile) await expect(page.locator('.profile-editor__dirty-badge')).toBeVisible()
    else await expect(page.locator('.review-page__textarea')).toHaveValue('Still here')
    await page.getByText('Retry & Leave').click()
    await expect(page.locator('.idle-page')).toBeVisible()
    expect(writes).toBe(2)
  })
}
