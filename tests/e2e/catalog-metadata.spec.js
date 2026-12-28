import { test, expect } from '@playwright/test'

// Model Bridge's shallow PUT merge: an extras object replaces the whole map.
async function record(page, path, data) {
  const writes = []
  await page.route(`**/api/v1/${path}`, route => {
    if (route.request().method() === 'PUT') {
      const patch = route.request().postDataJSON()
      writes.push(patch)
      Object.assign(data, patch)
    }
    return route.fulfill({ json: data })
  })
  return writes
}

test('bean and batch edits and archives preserve external edits and import metadata', async ({ page }) => {
  const bean = { id: 'coffee', roaster: 'Acme', name: 'Blend', variety: ['A, B'], decaf: true }
  const batch = {
    id: 'bag', beanId: bean.id, roastDate: '2026-03-01T15:00:00Z', weight: 250,
    frozen: true, extras: { bcUuid: 'import', bcRating: 4 },
  }
  await page.route('**/api/v1/beans', route => route.fulfill({ json: [bean] }))
  await page.route('**/api/v1/beans/coffee/batches*', route => route.fulfill({ json: [batch] }))
  const beans = await record(page, 'beans/coffee', bean)
  const batches = await record(page, 'bean-batches/bag', batch)
  await page.goto('/#/catalog/beans')
  await page.locator('.beans-tab__bean-row').click()
  const form = page.locator('.beans-tab__form').first()
  await form.locator('input').nth(1).fill('New blend')
  bean.roaster = 'Updated elsewhere'
  await form.getByRole('button', { name: 'Save', exact: true }).click()
  await expect.poll(() => beans).toEqual([{ name: 'New blend' }])
  await page.locator('.beans-tab__batch-row').click()
  const bag = page.locator('.beans-tab__form--batch-edit')
  await bag.locator('input').nth(1).fill('Light')
  batch.weight = 300
  await bag.getByRole('button', { name: 'Save' }).click()
  await expect.poll(() => batches).toEqual([{ roastLevel: 'Light' }])
  await page.locator('.beans-tab__batch-row').click()
  batch.extras.bcRating = 5
  await bag.getByRole('button', { name: 'Archive', exact: true }).click()
  await expect.poll(() => batches[1]).toEqual({ archived: true })
  await form.getByRole('button', { name: 'Archive', exact: true }).click()
  await expect.poll(() => beans[1]).toEqual({ archived: true })
  expect(batch.extras.bcRating).toBe(5)
  expect(bean.roaster).toBe('Updated elsewhere')
})

test('grinder edits only send changed keys and merge RPM into fresh extras', async ({ page }) => {
  const grinder = { id: 'mill', model: 'Mill', settingType: 'numeric', extras: { rpmMin: 200 } }
  await page.route('**/api/v1/grinders', route => route.fulfill({ json: [grinder] }))
  const writes = await record(page, 'grinders/mill', grinder)
  await page.goto('/#/catalog/grinders')
  await page.locator('.grinders-tab__item-row').click()
  const form = page.locator('.grinders-tab__edit')
  await form.locator('input').first().fill('New mill')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect.poll(() => writes).toEqual([{ model: 'New mill' }])
  await form.getByPlaceholder('e.g. 200').fill('300')
  grinder.extras = { bcUuid: 'import', runtimeDeviceId: 'device', rpmMax: 1400 }
  await form.getByRole('button', { name: 'Save' }).click()
  await expect.poll(() => writes[1]).toEqual({
    extras: { bcUuid: 'import', runtimeDeviceId: 'device', rpmMax: 1400, rpmMin: 300 },
  })
  await form.getByRole('button', { name: 'Archive', exact: true }).click()
  await expect.poll(() => writes[2]).toEqual({ archived: true })
})
