import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shortfall, summarizePockets, validateAmount } from './pockets.js'

const created = '2026-12-10T05:00:00Z'
const later = '2026-12-11T05:00:00Z'
const saku = { id: 's', name: 'Saku', date: '2026-12-10', created_at: created, archived: false }
const anchor = { amount: 1500000, date: '2026-12-10', created_at: '2026-12-10T04:00:00Z' }
const fill = { from_pocket: null, to_pocket: 's', amount: 500000 }
const spend = (amount, date, pocket_id = 's') => ({ type: 'expense', amount, date, pocket_id, created_at: later })

test('splitting keeps the total, spending reduces pocket and total', () => {
  const split = summarizePockets([], anchor, [saku], [fill])
  assert.deepEqual([split.total, split.main, split.pockets[0].balance], [1500000, 1000000, 500000])
  const after = summarizePockets([spend(25000, '2026-12-11')], anchor, [saku], [fill])
  assert.deepEqual([after.total, after.main, after.pockets[0].balance], [1475000, 1000000, 475000])
})

test('cover move pays the shortfall from the main pocket', () => {
  const cover = { from_pocket: null, to_pocket: 's', amount: 30000 }
  const result = summarizePockets([spend(530000, '2026-12-11')], anchor, [saku], [fill, cover])
  assert.deepEqual([result.total, result.main, result.pockets[0].balance], [970000, 970000, 0])
})

test('transactions dated before the pocket do not touch it', () => {
  const result = summarizePockets([spend(1000, '2026-12-01')], anchor, [saku], [fill])
  assert.equal(result.pockets[0].balance, 500000)
})

test('a backdated start date counts every transaction from that date', () => {
  const backdated = { ...saku, date: '2026-12-01' }
  const early = { ...spend(1000, '2026-12-01'), created_at: '2026-12-02T05:00:00Z' }
  const result = summarizePockets([early], anchor, [backdated], [fill])
  assert.equal(result.pockets[0].balance, 499000)
})

test('archived pocket falls back to the main pocket', () => {
  const result = summarizePockets([], anchor, [{ ...saku, archived: true }], [fill])
  assert.deepEqual([result.main, result.pockets], [1500000, []])
})

test('shortfall', () => {
  const pocket = { ...saku, balance: 20000 }
  const tx = { type: 'expense', amount: 50000, date: '2026-12-11' }
  assert.equal(shortfall(tx, pocket), 30000)
  assert.equal(shortfall({ ...tx, amount: 20000 }, pocket), 0)
  assert.equal(shortfall(tx, { ...pocket, balance: -5 }), 50000)
  assert.equal(shortfall({ ...tx, type: 'income' }, pocket), 0)
  assert.equal(shortfall({ ...tx, date: '2026-12-01' }, pocket), 0)
  assert.equal(shortfall(tx, undefined), 0)
})

test('validateAmount', () => {
  assert.equal(validateAmount(10, 10), null)
  assert.equal(validateAmount(0, 10, { allowZero: true }), null)
  for (const [amount, available] of [[0, 10], [-1, 10], [1.5, 10], [NaN, 10], [11, 10], [1, -5]]) {
    assert.ok(validateAmount(amount, available), `${amount}/${available}`)
  }
})
