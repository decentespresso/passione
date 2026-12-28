import { test } from 'node:test'
import assert from 'node:assert/strict'
import { supportsDye2Dashboard } from '../../src/composables/dye2Dashboard.js'

const plugin = {
  id: 'dye2.reaplugin', version: '0.1.24', loaded: true,
  api: [{ id: 'dashboard', type: 'http' }],
}

test('DYE2 dashboard requires version 0.1.24 or later', () => {
  for (const version of ['0.1.24', '0.1.24+build.2', '0.1.100', '0.2.0', '1.0.0']) {
    assert.equal(supportsDye2Dashboard([{ ...plugin, version }]), true, version)
  }
  for (const version of ['0.1.4', '0.1.23', '0.1.24-rc.1', '0.0.99', 'unknown', '0.2', null]) {
    assert.equal(supportsDye2Dashboard([{ ...plugin, version }]), false, version)
  }
})

test('only a loaded DYE2 plugin with an HTTP dashboard qualifies', () => {
  for (const change of [
    { id: 'other' }, { loaded: false }, { loaded: undefined }, { api: null },
    { api: [{ id: 'dashboard', type: 'websocket' }] },
    { api: [{ id: 'grinders', type: 'http' }] },
  ]) {
    assert.equal(supportsDye2Dashboard([{ ...plugin, ...change }]), false)
  }
  assert.equal(supportsDye2Dashboard(null), false)
  assert.equal(supportsDye2Dashboard([]), false)
})
