/**
 * E2E test: Best Brews page aggregates shot history correctly
 * and allows loading a best shot into the workflow.
 */

import { test, expect } from '@playwright/test'

async function loadApp(page) {
  await page.goto('/')
  await page.waitForSelector('.status-bar', { timeout: 10000 })
}

test.describe('Best Brews', () => {
  test('loads shots and displays grouped cards with metrics', async ({ page }) => {
    await loadApp(page)
    await page.waitForTimeout(500)

    await page.evaluate(() => window.__vueRouter.push('/auto-favorites'))
    await page.waitForTimeout(3000)

    // Group-by buttons should be visible with Bean + Profile selected by default
    const activeGroup = page.locator('.auto-fav__group-btn--active')
    await expect(activeGroup).toContainText('Bean + Profile')

    // Should show at least one card (mock has 2 shots with different profiles)
    const cards = page.locator('.auto-fav__card')
    const cardCount = await cards.count()
    expect(cardCount).toBeGreaterThan(0)

    // Each card should have metrics
    const firstCard = cards.first()
    await expect(firstCard.locator('.auto-fav__card-count')).toContainText('shot')

    // Should show rating if available
    const metrics = firstCard.locator('.auto-fav__metric')
    const metricCount = await metrics.count()
    expect(metricCount).toBeGreaterThan(0)
  })

  test('switching group-by recomputes without reloading', async ({ page }) => {
    await loadApp(page)
    await page.waitForTimeout(500)

    await page.evaluate(() => window.__vueRouter.push('/auto-favorites'))
    await page.waitForTimeout(3000)

    // Count cards with default grouping (Bean + Profile)
    const initialCount = await page.locator('.auto-fav__card').count()

    // Switch to Profile only
    await page.getByRole('button', { name: 'Profile', exact: true }).click()
    await page.waitForTimeout(500)

    // Should recompute — may have different card count
    const profileCount = await page.locator('.auto-fav__card').count()
    expect(profileCount).toBeGreaterThan(0)

    // The active button should now be Profile
    const activeGroup = page.locator('.auto-fav__group-btn--active')
    await expect(activeGroup).toHaveText('Profile')

    // Switch to Bean
    await page.getByRole('button', { name: 'Bean', exact: true }).click()
    await page.waitForTimeout(500)

    const beanCount = await page.locator('.auto-fav__card').count()
    expect(beanCount).toBeGreaterThan(0)
  })

  test('Load button applies the group profile to workflow', async ({ page }) => {
    await loadApp(page)
    await page.waitForTimeout(500)

    await page.evaluate(() => window.__vueRouter.push('/auto-favorites'))
    await page.waitForTimeout(3000)

    // Click Load on the first card
    const loadBtn = page.locator('.auto-fav__action-btn').first()
    await expect(loadBtn).toContainText('Load')
    await loadBtn.click()

    // Should navigate to home
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/#\/$/)

    // Verify workflow was updated
    const workflow = await page.evaluate(async () => {
      const res = await fetch('/api/v1/workflow')
      return res.json()
    })

    // The loaded profile should be from one of the mock shots
    expect(workflow.profile).toBeTruthy()
    expect(workflow.profile.title).toBeTruthy()
  })

  test('Show Shots navigates to grouped history', async ({ page }) => {
    await loadApp(page)
    await page.waitForTimeout(500)

    await page.evaluate(() => window.__vueRouter.push('/auto-favorites'))
    await page.waitForTimeout(3000)

    // Click Show Shots on the first card
    const showBtn = page.locator('.auto-fav__action-btn--secondary').first()
    await expect(showBtn).toContainText('Show Shots')
    await showBtn.click()

    await page.waitForTimeout(1000)

    // Should navigate to history
    await expect(page).toHaveURL(/history/)
  })
})

test('Best Brews restores the best actual shot and filters all three dimensions through reload', async ({ page }) => {
  const shots = ['newest', 'best', 'other-grinder', 'other-profile', 'other-bean'].map((id, i) => ({
    id, timestamp: `2026-01-0${5 - i}T10:00:00Z`, annotations: { enjoyment: i === 1 ? 9.5 : 6 },
    workflow: {
      profile: { title: i === 3 ? 'Turbo' : 'Classic' },
      context: {
        coffeeName: i === 4 ? 'Other' : 'A | B + C', grinderModel: i === 2 ? 'Conical' : 'Flat',
        targetDoseWeight: 17 + i, targetYield: 34 + i * 2, grinderSetting: String(10 + i),
      },
    },
  }))
  await page.route('**/api/v1/shots?*', route => {
    const id = new URL(route.request().url()).searchParams.get('ids')
    return route.fulfill({ json: { items: id ? shots.filter(s => s.id === id) : shots, total: shots.length } })
  })
  let update
  await page.route('**/api/v1/workflow', route => {
    if (route.request().method() === 'PUT') update = route.request().postDataJSON()
    return route.fulfill({ json: update ?? { context: {} } })
  })
  await page.goto('/#/auto-favorites')
  const all = page.getByRole('button', { name: 'Bean + Profile + Grinder' })
  await all.click()
  const card = page.locator('.auto-fav__card').first()
  await expect(card).toContainText('2 shots · 2 rated')
  await expect(card).toContainText('Load Best Shot · 95%')
  await card.getByText('Show Shots').click()
  await expect(page).toHaveURL(/history\?/, { timeout: 1500 })
  await page.reload()
  await expect(page.locator('.shot-history__row')).toHaveCount(2)
  await expect(page.locator('.shot-history__group')).toContainText('A | B + C · Classic · Flat')
  await page.locator('.shot-history__group').click()
  await expect(page.locator('.shot-history__row')).toHaveCount(5)
  await page.goto('/#/auto-favorites')
  await all.click()
  await card.getByText(/Load Best Shot/).click()
  await expect.poll(() => update?.context?.targetDoseWeight).toBe(18)
  expect(update.context).toMatchObject({ targetYield: 36, grinderModel: 'Flat', grinderSetting: '11', coffeeName: 'A | B + C' })
  expect(update.profile.title).toBe('Classic')
})
