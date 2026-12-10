import assert from 'node:assert/strict'
import { test } from 'node:test'
import { axisTicks, chartSeries, currentBalance, expenseByCategory, filterTransactions, monthlySeries, paginate, percentChange, periodRange, summarize, today, validate, validateBalance, validateCategory, yearlySeries } from './transactions.js'

test('currentBalance', () => {
  const anchor = { amount: 500000, date: '2026-12-15', created_at: '2026-12-15T05:00:00+00:00' }
  const spend = (date, created_at) => ({ type: 'expense', amount: 1000, date, created_at })
  const later = '2026-12-15T06:00:00+00:00'
  assert.equal(currentBalance([spend('2026-12-05', later)], anchor), 500000)
  assert.equal(currentBalance([spend('2026-12-15', '2026-12-15T04:00:00+00:00')], anchor), 500000)
  assert.equal(currentBalance([spend('2026-12-15', later)], anchor), 499000)
  assert.equal(currentBalance([spend('2026-12-16', later)], anchor), 499000)
  assert.equal(currentBalance([spend('2026-12-05', later)], null), -1000)
})

test('backdated anchor counts every entry from its date on', () => {
  const anchor = { amount: 500000, date: '2026-12-01', created_at: '2026-12-15T05:00:00+00:00' }
  const spend = (date) => ({ type: 'expense', amount: 1000, date, created_at: '2026-12-02T05:00:00+00:00' })
  assert.equal(currentBalance([spend('2026-11-30'), spend('2026-12-01'), spend('2026-12-10')], anchor), 498000)
})

test('validateBalance', () => {
  assert.equal(validateBalance(0, '2026-12-15', '2026-12-15'), null)
  for (const bad of [-1, 1.5, NaN]) assert.ok(validateBalance(bad, '2026-12-15', '2026-12-15'))
  for (const date of ['', '2026-12-16']) assert.ok(validateBalance(0, date, '2026-12-15'))
})

const valid = { type: 'expense', amount: 15000, category: 'Makan', date: '2026-12-03' }

test('validate', () => {
  assert.equal(validate(valid), null)
  for (const bad of [
    { type: 'x' },
    { amount: 0 },
    { amount: -1 },
    { amount: 1.5 },
    { amount: NaN },
    { category: 'x' },
    { date: '' },
  ]) {
    assert.ok(validate({ ...valid, ...bad }), JSON.stringify(bad))
  }
})

test('summarize', () => {
  assert.deepEqual(summarize([]), { income: 0, expense: 0, balance: 0 })
  assert.deepEqual(
    summarize([{ type: 'income', amount: 100 }, { type: 'expense', amount: 150 }]),
    { income: 100, expense: 150, balance: -50 },
  )
})

test('today uses local date', () => {
  assert.equal(today(new Date(2026, 0, 5, 0, 30)), '2026-01-05')
})

const rows = [
  { type: 'expense', amount: 10, category: 'Makan', date: '2026-12-01' },
  { type: 'expense', amount: 30, category: 'Transport', date: '2026-11-30' },
  { type: 'expense', amount: 5, category: 'Makan', date: '2026-12-02' },
  { type: 'income', amount: 100, category: 'Gaji', date: '2026-12-02' },
]

test('filterTransactions', () => {
  assert.equal(filterTransactions(rows, {}).length, 4)
  assert.equal(filterTransactions(rows, { month: '2026-12' }).length, 3)
  assert.deepEqual(filterTransactions(rows, { month: '2026-12', type: 'expense', category: 'Makan' }), [rows[0], rows[2]])
})

test('filterTransactions query', () => {
  const list = [
    { date: '2026-12-01', type: 'expense', category: 'Makan', note: 'Nasi Goreng' },
    { date: '2026-12-02', type: 'expense', category: 'Transport', note: '' },
  ]
  assert.deepEqual(filterTransactions(list, { query: ' goreng ' }), [list[0]])
  assert.deepEqual(filterTransactions(list, { query: 'TRANS' }), [list[1]])
  assert.equal(filterTransactions(list, { query: '   ' }).length, 2)
  assert.equal(filterTransactions(list, { query: 'goreng', category: 'Transport' }).length, 0)
})

test('expenseByCategory sums expenses, largest first', () => {
  assert.deepEqual(expenseByCategory(rows), [
    { category: 'Transport', amount: 30 },
    { category: 'Makan', amount: 15 },
  ])
})

test('monthlySeries crosses a year boundary and fills empty months', () => {
  const series = monthlySeries(rows, '2027-01', 3)
  assert.deepEqual(series.map((m) => m.month), ['2026-11', '2026-12', '2027-01'])
  assert.deepEqual(series[1], { month: '2026-12', income: 100, expense: 15, net: 85 })
  assert.deepEqual(series[2], { month: '2027-01', income: 0, expense: 0, net: 0 })
})

test('yearlySeries fills gap years and includes the current year', () => {
  const series = yearlySeries([{ type: 'income', amount: 100, date: '2024-05-01' }], '2026')
  assert.deepEqual(series.map((y) => y.year), ['2024', '2025', '2026'])
  assert.deepEqual(series[0], { year: '2024', income: 100, expense: 0, net: 100 })
  assert.deepEqual(yearlySeries([], '2026'), [{ year: '2026', income: 0, expense: 0, net: 0 }])
})

test('periodRange', () => {
  const now = new Date(2027, 0, 3)
  const range = (preset) => Object.values(periodRange({ preset }, now)).join(' ')
  assert.equal(range('7'), '2026-12-28 2027-01-03')
  assert.equal(range('month'), '2027-01-01 2027-01-31')
  assert.equal(range('lastMonth'), '2026-12-01 2026-12-31')
  assert.equal(range('year'), '2027-01-01 2027-12-31')
  assert.equal(range('all'), ' ')
  assert.deepEqual(periodRange({ preset: 'custom', from: '2026-02-01', to: '2026-02-03' }, now), { from: '2026-02-01', to: '2026-02-03' })
})

test('filterTransactions date range is inclusive', () => {
  assert.deepEqual(filterTransactions(rows, { from: '2026-11-30', to: '2026-12-01' }), [rows[0], rows[1]])
})

test('chartSeries picks days, months or years by range length', () => {
  const keys = (from, to) => chartSeries(rows, { from, to }, '2026').map((p) => p.key)
  assert.equal(keys('2028-02-01', '2028-02-29').length, 29)
  assert.deepEqual(keys('2026-11-30', '2026-12-01'), ['2026-11-30', '2026-12-01'])
  assert.deepEqual(keys('2026-11-30', '2027-01-01'), ['2026-11', '2026-12', '2027-01'])
  assert.deepEqual(keys('2024-12-31', '2027-01-01'), ['2024', '2025', '2026', '2027'])
  assert.deepEqual(keys('', ''), ['2026'])
  // A partial month counts only the days inside the range.
  assert.equal(chartSeries(rows, { from: '2026-12-02', to: '2027-02-01' }, '2026')[0].expense, 5)
})

test('axisTicks covers zero, negatives and an empty range', () => {
  assert.deepEqual(axisTicks([0, 1200000]), [0, 500000, 1000000, 1500000])
  assert.deepEqual(axisTicks([-100, 200]), [-100, 0, 100, 200])
  assert.deepEqual(axisTicks([-300]), [-300, -200, -100, 0])
  assert.deepEqual(axisTicks([0, 0]), [0, 1, 2, 3])
})

test('paginate slices and clamps the page', () => {
  assert.deepEqual(paginate([1, 2, 3], 2, 2), { items: [3], page: 2, pages: 2 })
  assert.deepEqual(paginate([1, 2], 2, 2), { items: [1, 2], page: 1, pages: 1 })
  assert.deepEqual(paginate([], 0, 2), { items: [], page: 1, pages: 1 })
})

test('custom categories', () => {
  assert.equal(validate({ ...valid, category: 'Kopi' }, ['Kopi']), null)
  assert.equal(validateCategory('Kopi', ['Makan']), null)
  for (const bad of ['', 'makan', 'x'.repeat(31)]) assert.ok(validateCategory(bad, ['Makan']))
})

test('percentChange', () => {
  assert.equal(percentChange(150, 100), 50)
  assert.equal(percentChange(50, 100), -50)
  assert.equal(percentChange(10, 0), null)
})
