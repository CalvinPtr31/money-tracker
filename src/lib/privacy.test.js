import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setHidden } from './privacy.js'
import { formatCompact, formatRupiah, formatRupiahFull } from './transactions.js'

test('hiding masks displayed amounts but not the full format', () => {
  setHidden(true)
  try {
    assert.equal(formatRupiah(15000), 'Rp ••••')
    assert.equal(formatCompact(15000), '••')
    assert.match(formatRupiahFull(15000), /15\.000/)
  } finally {
    setHidden(false)
  }
  assert.match(formatRupiah(15000), /15\.000/)
})
