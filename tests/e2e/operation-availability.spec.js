import { test, expect } from '@playwright/test'

test('disabled operations block buttons and keys, and defaults restore a positive water duration', async ({ page }) => {
  const workflow = {
    context: {}, steamSettings: { targetTemperature: 0, duration: 0 },
    rinseData: { duration: 0 }, hotWaterData: { volume: 0, duration: 0 },
  }
  await page.route('**/api/v1/workflow', route => {
    if (route.request().method() === 'PUT') Object.assign(workflow, route.request().postDataJSON())
    return route.fulfill({ json: workflow })
  })
  const starts = []
  await page.route('**/api/v1/machine/state/*', route => {
    starts.push(route.request().url())
    return route.fulfill({ json: {} })
  })
  await page.goto('/')
  for (const label of ['Steam', 'Hot Water', 'Flush']) {
    await expect(page.locator('.action-button', { hasText: label })).toBeDisabled()
  }
  for (const key of ['s', '3', 'w', '4', 'f', '1']) await page.keyboard.press(key)
  await expect(page.getByText(/Disabled for the next brew/).first()).toBeVisible()
  expect(starts).toEqual([])
  await page.evaluate(() => window.__vueRouter.replace('/recipe/edit'))
  await page.getByTestId('recipe-op-hotwater').click()
  await page.getByText('Use defaults', { exact: true }).click()
  await expect.poll(() => workflow.hotWaterData.duration).toBe(60)
  expect(workflow.hotWaterData.volume).toBe(200)
  expect(workflow.steamSettings.targetTemperature).toBe(0)
  await page.locator('.bottom-bar__home').click()
  await expect(page.locator('.action-button', { hasText: 'Hot Water' })).toBeEnabled()
  await page.keyboard.press('w')
  await expect.poll(() => starts.length).toBe(1)
})
