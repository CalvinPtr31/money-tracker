import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shortfall, summarizePockets, targetProgress, validateAmount, validateMove, validateTarget, walletWithout } from './pockets.js'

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

test('walletWithout drops a transaction together with its cover', () => {
  const tx = { ...spend(530000, '2026-12-11'), id: 't' }
  const cover = { from_pocket: null, to_pocket: 's', amount: 30000, transaction_id: 't' }
  const result = walletWithout('t', [tx], anchor, [saku], [fill, cover])
  assert.deepEqual([result.total, result.main, result.pockets[0].balance], [1500000, 1000000, 500000])
})

test('a target reserves money from the main pocket until it is closed', () => {
  const hp = { ...saku, target: 800000 }
  const open = summarizePockets([], anchor, [hp], [fill])
  assert.deepEqual([open.total, open.main, open.pockets, open.targets[0].balance], [1500000, 1000000, [], 500000])
  const closed = summarizePockets([], anchor, [{ ...hp, archived: true }], [fill])
  assert.deepEqual([closed.total, closed.main, closed.targets], [1500000, 1500000, []])
})

test('targetProgress', () => {
  const goal = { target: 900, deadline: null }
  assert.deepEqual(targetProgress(goal, 300, '2026-12-03'), { percent: 33, remaining: 600, reached: false, overdue: false, perMonth: null })
  assert.equal(targetProgress({ ...goal, deadline: '2027-02-01' }, 300, '2026-12-03').perMonth, 300)
  assert.equal(targetProgress({ ...goal, deadline: '2026-12-31' }, 300, '2026-12-03').perMonth, 600)
  assert.equal(targetProgress({ ...goal, deadline: '2026-12-01' }, 300, '2026-12-03').overdue, true)
  const done = targetProgress({ ...goal, deadline: '2026-12-01' }, 1000, '2026-12-03')
  assert.deepEqual([done.percent, done.reached, done.overdue], [100, true, false])
  assert.equal(targetProgress(goal, 899, '2026-12-03').percent, 99)
})

test('validateTarget', () => {
  const good = { name: 'HP', target: 1, deadline: null }
  assert.equal(validateTarget(good, '2026-12-03'), null)
  for (const bad of [{ name: '' }, { target: 0 }, { target: 1.5 }, { deadline: '2026-12-02' }]) {
    assert.ok(validateTarget({ ...good, ...bad }, '2026-12-03'))
  }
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

test('validateMove', () => {
  const wallet = { main: 100, pockets: [{ id: 'a', balance: 50 }] }
  assert.equal(validateMove({ from: '', to: 'a', amount: 100 }, wallet), null)
  assert.equal(validateMove({ from: 'a', to: '', amount: 50 }, wallet), null)
  assert.ok(validateMove({ from: 'a', to: '', amount: 51 }, wallet))
  assert.ok(validateMove({ from: 'a', to: 'a', amount: 1 }, wallet))
  assert.ok(validateMove({ from: '', to: 'a', amount: 0 }, wallet))
})
