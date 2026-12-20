import { test, expect } from '@playwright/test'

const editor = '/#/advanced-editor/profile-test1234567890abcdef'
const workflow = '/api/v1/workflow'
const useButton = page => page.getByRole('button', { name: 'Use Profile', exact: true })

let previousProfile

test.beforeEach(async ({ request }) => {
  previousProfile = (await (await request.get(workflow)).json()).profile
  await request.put('/api/v1/machine/state/idle')
  await request.put(workflow, { data: { profile: { title: 'Before activation' } } })
})

test.afterEach(async ({ request }) => {
  await request.put(workflow, { data: { profile: previousProfile } })
})

test('use an edited profile for the next brew without saving it to the library', async ({ page, request }) => {
  const writes = []
  page.on('request', req => {
    const path = new URL(req.url()).pathname
    if (['PUT', 'POST'].includes(req.method()) && /^\/api\/v1\/(workflow|machine\/profile|profiles)/.test(path)) {
      writes.push({ path, data: req.postDataJSON() })
    }
  })
  await page.goto(editor)
  const duration = page.locator('[aria-label="Frame duration"]').first()
  await duration.locator('[aria-label="Increase value"]').click()
  const seconds = Number(await duration.getAttribute('aria-valuenow'))
  await useButton(page).click()
  await expect(page.getByText('Next brew: Classic Blooming')).toBeVisible()
  expect(writes.map(w => w.path)).toEqual([workflow])
  expect(Object.keys(writes[0].data)).toEqual(['profile'])
  expect(writes[0].data.profile.steps[0].seconds).toBe(seconds)
  expect(writes[0].data.profile).not.toHaveProperty('frames')
  await expect(page.locator('.profile-editor__dirty-badge')).toBeVisible()
  // Replace bypasses the router's tap debounce but still runs the draft guard.
  await page.evaluate(() => { window.__vueRouter.replace('/') })
  await page.getByRole('button', { name: 'Discard' }).click()
  await expect(page.locator('.layout-widget__profile')).toHaveText('Classic Blooming')
  await page.reload()
  await expect(page.locator('.layout-widget__profile')).toHaveText('Classic Blooming')
  expect((await (await request.get(workflow)).json()).profile.steps[0].seconds).toBe(seconds)
})

test('library Save alone does not activate a profile', async ({ page, request }) => {
  await page.goto('/#/advanced-editor')
  await page.locator('.profile-editor__bar-btn--save').click()
  await expect(page.getByText('Profile saved', { exact: true })).toBeVisible()
  expect((await (await request.get(workflow)).json()).profile.title).toBe('Before activation')
})

for (const path of [editor, '/#/profiles?from=workflow', '/#/profile-info/profile-test1234567890abcdef']) {
  test(`rejected activation keeps the current screen and permits retry: ${path}`, async ({ page, request }) => {
    await page.goto(path)
    if (path.includes('profiles?')) await page.locator('.profile-selector__item').filter({ hasText: 'Classic Blooming' }).first().click()
    await page.route('**/api/v1/workflow', route => route.request().method() === 'PUT'
      ? route.fulfill({ status: 503, json: { error: 'Machine unavailable' } }) : route.continue())
    await useButton(page).click()
    await expect(page.getByText('Could not apply profile. Try again.')).toBeVisible()
    await expect(page).toHaveURL(path)
    await expect(useButton(page)).toBeEnabled()
    expect((await (await request.get(workflow)).json()).profile.title).toBe('Before activation')
    await page.unroute('**/api/v1/workflow')
    await useButton(page).click()
    await expect(page.getByText('Next brew: Classic Blooming')).toBeVisible()
    expect((await (await request.get(workflow)).json()).profile.title).toBe('Classic Blooming')
  })
}
