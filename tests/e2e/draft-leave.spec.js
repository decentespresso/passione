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

test('a failed cache read after a confirmed review write does not repeat the save', async ({ page }) => {
  const id = 'shot-2026-02-13-100000'
  await page.goto(`/#/shot-review/${id}`)
  await page.locator('.review-page__textarea').fill('Already saved')
  let writes = 0
  let reads = 0
  await page.route(`**/api/v1/shots/${id}`, route => {
    writes++
    return route.fulfill({ json: {} })
  })
  await page.route(`**/api/v1/shots?ids=${id}`, route => {
    reads++
    return route.fulfill({ status: 503 })
  })
  await page.locator('.bottom-bar__home').click()
  await page.getByText('Save & Leave', { exact: true }).click()
  await expect(page.locator('.idle-page')).toBeVisible()
  expect(writes).toBe(1)
  expect(reads).toBeGreaterThan(0)
})

test('detail rating previews a drag and writes one Decaid score on release', async ({ page }) => {
  const scores = []
  await page.route('**/api/v1/shots/shot-2026-02-13-100000', route => {
    scores.push(route.request().postDataJSON().annotations.enjoyment)
    return route.fulfill({ json: {} })
  })
  await page.goto('/#/shot/shot-2026-02-13-100000')
  const slider = page.locator('.rating-input__slider')
  await slider.evaluate(el => {
    for (const val of [21, 33, 54]) {
      el.value = val
      el.dispatchEvent(new Event('input'))
    }
  })
  await expect(page.locator('.rating-input__label')).toHaveText('54%')
  expect(scores).toEqual([])
  await slider.dispatchEvent('change')
  await expect.poll(() => scores).toEqual([5.4])
})
