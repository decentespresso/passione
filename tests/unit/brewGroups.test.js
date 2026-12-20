import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rankBrews, groupIdentity } from '../../src/composables/brewGroups.js'

test('ranking excludes missing metrics independently and uses newest best-rated shot', () => {
  const [group, unrated] = rankBrews([
    { id: 1, profileName: 'A', rating: 60, doseIn: 18 },
    { id: 2, profileName: 'A', rating: 90, doseOut: 36 },
    { id: 3, profileName: 'A', rating: 90, duration: 22 },
    { id: 4, profileName: 'A', rating: 0 },
    { id: 5, profileName: 'B' },
  ], 'profile')
  assert.equal(group.count, 4)
  assert.equal(group.ratedCount, 3)
  assert.equal(group.best.id, 2)
  assert.equal(group.avgRating, 80)
  assert.equal(group.avgDose, 18)
  assert.equal(group.avgYield, 36)
  assert.equal(group.avgDuration, 22)
  assert.equal(unrated.best, null)
})

test('display separators, unnamed batches and grinder IDs cannot collide in the exact filter', () => {
  const key = shot => groupIdentity(shot, 'bean+profile+grinder').key
  assert.notEqual(key({ coffeeName: 'A · B', profileName: 'C' }), key({ coffeeName: 'A', profileName: 'B · C' }))
  assert.notEqual(key({ beanBatchId: '1' }), key({ beanBatchId: '2' }))
  assert.notEqual(key({ grinderModel: 'A', grinderId: '1' }), key({ grinderModel: 'A', grinderId: '2' }))
})

test('Decaid scores round-trip as percentages and legacy percentages are not scaled twice', async () => {
  const { normalizeShot, normalizeShotSlim, toEnjoyment } = await import('../../src/composables/useShotNormalize.js')
  for (const normalize of [normalizeShot, normalizeShotSlim]) {
    for (const score of [1, 7.5, 10]) {
      const shot = normalize({ annotations: { enjoyment: score } })
      assert.equal(shot.rating, score * 10)
      assert.equal(toEnjoyment(shot.rating), score)
      assert.equal(normalize(shot).rating, shot.rating)
    }
    assert.equal(normalize({ annotations: { enjoyment: 80 } }).rating, 80)
    assert.equal(normalize({ metadata: { rating: 5 } }).rating, 5)
  }
})
