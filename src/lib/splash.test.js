import assert from 'node:assert/strict'
import { test } from 'node:test'
import { splashWanted } from './splash.js'

const device = (narrow, reduced) => (query) => ({ matches: query.includes('max-width') ? narrow : reduced })

test('splashWanted', () => {
  assert.equal(splashWanted(device(true, false)), true)
  assert.equal(splashWanted(device(false, false)), false)
  assert.equal(splashWanted(device(true, true)), false)
})
