import { test } from 'node:test'
import assert from 'node:assert/strict'
import { grinderPatch, mergeGrinderExtras } from '../../src/composables/catalogPatch.js'

test('changing a preset omits unchanged metadata and preserves the full edited list', () => {
  const grinder = { model: 'Mill', settingValues: ['A'], extras: { bcUuid: 'import' } }
  const edited = structuredClone(grinder)
  edited.settingValues.push('B')
  assert.deepEqual(grinderPatch(grinder, edited), { settingValues: ['A', 'B'] })
})

test('link and unlink preserve unrelated grinder metadata', () => {
  const extras = { bcUuid: 'import', rpmMin: 150, custom: { nested: true } }
  const linked = mergeGrinderExtras('mill', { id: 'mill', extras }, { runtimeDeviceId: 'device' })
  assert.deepEqual(linked, { ...extras, runtimeDeviceId: 'device' })
  assert.deepEqual(mergeGrinderExtras('mill', { id: 'mill', extras: linked }, {
    runtimeDeviceId: undefined,
  }), extras)
  assert.equal(linked.runtimeDeviceId, 'device')
})

test('refuse to replace extras if the fresh grinder cannot be verified', () => {
  for (const current of [null, { id: 'other' }, { id: 'mill', extras: 'invalid' }]) {
    assert.throws(() => mergeGrinderExtras('mill', current, { rpmMin: 300 }))
  }
})
