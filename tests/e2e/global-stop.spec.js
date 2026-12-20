import { test, expect } from '@playwright/test'

async function drive(request, state) {
  const response = await request.put(`/api/v1/machine/state/${state}`)
  expect(response.ok()).toBe(true)
}

test.beforeEach(({ request }) => drive(request, 'idle'))
test.afterEach(({ request }) => drive(request, 'idle'))

async function stopFromCurrentPage(page, request, state) {
  const url = page.url()
  await drive(request, state)
  const stop = page.locator('.global-stop')
  await expect(stop).toHaveText('Stop')
  await stop.click()
  await expect(page.locator('.status-bar__state')).toHaveText('idle')
  await expect(stop).toBeHidden()
  await expect(page).toHaveURL(url)
}

test('external espresso preserves a modified profile and Stop survives a rejected write', async ({ page, request }) => {
  await page.goto('/#/advanced-editor/profile-test1234567890abcdef')
  await page.locator('[aria-label="Frame duration"] [aria-label="Increase value"]').first().click()
  const badge = page.locator('.profile-editor__dirty-badge')
  await expect(badge).toBeVisible()
  await drive(request, 'espresso')
  await page.route('**/api/v1/machine/state/idle', route => route.fulfill({ status: 503 }), { times: 1 })
  const stop = page.locator('.global-stop')
  await stop.click()
  await expect(page.getByText(/Could not stop the operation/)).toBeVisible()
  await expect(page.locator('.profile-editor__confirm')).toBeHidden()
  await stop.click()
  await expect(stop).toBeHidden()
  await expect(badge).toBeVisible()
  await expect(page.locator('.profile-editor__confirm')).toBeHidden()
})

test('steam leaves draft tasting notes intact', async ({ page, request }) => {
  await page.goto('/#/shot-review/shot-2026-02-13-100000')
  const notes = page.locator('.review-page__textarea')
  await notes.fill('Preserve this draft')
  await stopFromCurrentPage(page, request, 'steam')
  await expect(notes).toHaveValue('Preserve this draft')
  await expect(page.locator('.review-page__confirm')).toBeHidden()
})

test('Stop is tappable above the layout drawer', async ({ page, request }) => {
  await page.goto('/#/?editLayout=true')
  await page.locator('.edit-overlay__zone--centerRight').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await stopFromCurrentPage(page, request, 'hotWater')
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('leaving the flush screen for Settings keeps Stop until observed idle', async ({ page, request }) => {
  await page.goto('/')
  await page.locator('.idle-page').waitFor()
  await drive(request, 'flush')
  await expect(page.locator('.flush-page__stop-btn')).toBeVisible()
  const stop = page.locator('.global-stop')
  await expect(stop).toBeHidden()
  await expect(async () => {
    await page.keyboard.press(',')
    await expect(page.locator('.settings-page')).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 5000 })
  await page.route('**/api/v1/machine/state/idle', route => route.fulfill({ json: {} }))
  const accepted = page.waitForResponse('**/api/v1/machine/state/idle')
  await stop.click()
  await accepted
  await expect(stop).toBeVisible()
  await drive(request, 'idle')
  await expect(stop).toBeHidden()
  await expect(page.locator('.settings-page')).toBeVisible()
})
