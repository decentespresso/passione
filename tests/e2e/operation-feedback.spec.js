import { test, expect } from '@playwright/test'

const drive = (request, state) => request.put(`/api/v1/machine/state/${state}`)
test.beforeEach(({ request }) => drive(request, 'idle'))
test.afterEach(({ request }) => drive(request, 'idle'))

for (const [mode, enabled, connected, hint] of [
  ['normal', true, true, 'weight stop configured, not confirmed'],
  ['normal', false, true, 'weight stop off'],
  ['full', true, true, 'weight stop off'],
  ['normal', true, false, 'No scale'],
]) {
  test(`hot water: ${mode}, enabled ${enabled}, connected ${connected}`, async ({ page, request }) => {
    await page.route('**/api/v1/workflow', route => route.fulfill({ json: {
      context: {}, hotWaterData: { volume: 200, duration: 60 },
    } }))
    await page.route('**/api/v1/settings', route => route.fulfill({ json: { gatewayMode: mode, stopHotWaterAtWeight: enabled } }))
    if (!connected) await page.routeWebSocket('**/ws/v1/scale/snapshot', ws => ws.send('{"status":"disconnected"}'))
    let tares = 0
    page.on('request', req => { if (req.url().endsWith('/scale/tare')) tares++ })
    await page.goto('/')
    await page.locator('.idle-page').waitFor()
    await drive(request, 'hotWater')
    await expect(page.locator('.hotwater-page__mode-hint')).toContainText(hint)
    await expect(page.locator('.hotwater-page__timer-text')).toContainText('ml')
    await drive(request, 'idle')
    await expect(page.getByText('Hot water ended', { exact: true })).toBeVisible()
    expect(tares).toBe(0)
  })
}

for (const [operation, message] of [['espresso', 'Shot ended'], ['steam', 'Steam ended'], ['flush', 'Flush ended']]) {
  test(`${operation} does not guess the stop reason`, async ({ page, request }) => {
    await page.goto('/')
    await page.locator('.idle-page').waitFor()
    await drive(request, operation)
    await page.locator(`.${operation}-page`).waitFor()
    await drive(request, 'idle')
    await expect(page.getByText(message, { exact: true })).toBeVisible()
  })
}

test('external hot water with a disabled target does not promise a stop', async ({ page, request }) => {
  await page.route('**/api/v1/workflow', route => route.fulfill({ json: {
    context: {}, hotWaterData: { volume: 0, duration: 0 },
  } }))
  await page.goto('/')
  await page.locator('.idle-page').waitFor()
  await drive(request, 'hotWater')
  await expect(page.locator('.hotwater-page__mode-hint')).toContainText('No volume target')
  await expect(page.locator('.hotwater-page__timer-text')).toHaveText('Not set')
  await expect(page.getByRole('button', { name: 'Stop hot water' })).toBeVisible()
})
