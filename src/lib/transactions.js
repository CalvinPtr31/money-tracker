import { isHidden } from './privacy.js'

export const CATEGORIES = ['Makan', 'Transport', 'Belanja', 'Tagihan', 'Gaji', 'Lainnya']

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export const formatRupiahFull = (amount) => rupiah.format(amount)

export const formatRupiah = (amount) => (isHidden() ? 'Rp ••••' : formatRupiahFull(amount))

export const formatDate = (date) =>
  new Date(`${date}T00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

// An anchor set for its own day is the money held at that moment, so same-day entries
// recorded before it are already covered. A backdated anchor is the balance at the
// start of that day, so every entry from that date on counts.
export function currentBalance(transactions, anchor) {
  if (!anchor) return summarize(transactions).balance
  const setAt = Date.parse(anchor.created_at)
  const backdated = anchor.date < today(new Date(setAt))
  const after = transactions.filter(
    (t) => t.date > anchor.date || (t.date === anchor.date && (backdated || Date.parse(t.created_at) > setAt)),
  )
  return anchor.amount + summarize(after).balance
}

export const validatePastDate = (date, now = today()) =>
  !date || date > now ? 'Tanggal wajib diisi dan tidak boleh di masa depan.' : null

export function validateBalance(amount, date, now) {
  if (!Number.isSafeInteger(amount) || amount < 0) return 'Saldo harus bilangan bulat 0 atau lebih.'
  return validatePastDate(date, now)
}

// Local date as YYYY-MM-DD; toISOString() would give the UTC date.
export const today = (now = new Date()) =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')

export function validate({ type, amount, category, date }, categories = CATEGORIES) {
  if (type !== 'income' && type !== 'expense') return 'Jenis tidak valid.'
  if (!Number.isSafeInteger(amount) || amount <= 0) return 'Jumlah harus bilangan bulat lebih dari 0.'
  if (!categories.includes(category)) return 'Kategori tidak valid.'
  if (!date) return 'Tanggal wajib diisi.'
  return null
}

export function validateCategory(name, existing) {
  if (!name) return 'Nama kategori wajib diisi.'
  if (name.length > 30) return 'Nama kategori maksimal 30 karakter.'
  if (existing.some((c) => c.toLowerCase() === name.toLowerCase())) return 'Kategori itu sudah ada.'
  return null
}

export function summarize(transactions) {
  let income = 0
  let expense = 0
  for (const t of transactions) {
    if (t.type === 'income') income += t.amount
    else expense += t.amount
  }
  return { income, expense, balance: income - expense }
}

// Empty filter values match everything. month is a date prefix: YYYY, YYYY-MM or YYYY-MM-DD.
// from and to are inclusive dates.
// query matches part of the note or category name, ignoring case.
export const filterTransactions = (transactions, { month = '', from = '', to = '', type = '', category = '', query = '' }) => {
  const needle = query.trim().toLowerCase()
  return transactions.filter(
    (t) =>
      t.date.startsWith(month) &&
      (!from || t.date >= from) &&
      (!to || t.date <= to) &&
      (!type || t.type === type) &&
      (!category || t.category === category) &&
      (!needle || `${t.note ?? ''}
${t.category}`.toLowerCase().includes(needle)),
  )
}

export function expenseByCategory(transactions) {
  const totals = new Map()
  for (const t of transactions) {
    if (t.type === 'expense') totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount)
  }
  return [...totals]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
}

const monthKey = (date) => today(date).slice(0, 7)

// The `count` months ending at endMonth (YYYY-MM), oldest first.
export function monthlySeries(transactions, endMonth, count) {
  const [year, month] = endMonth.split('-').map(Number)
  return Array.from({ length: count }, (_, i) => {
    const key = monthKey(new Date(year, month - count + i, 1))
    const { income, expense, balance } = summarize(filterTransactions(transactions, { month: key }))
    return { month: key, income, expense, net: balance }
  })
}

// Every year from the oldest to the newest transaction, always including currentYear. Oldest first.
export function yearlySeries(transactions, currentYear) {
  const years = [Number(currentYear), ...transactions.map((t) => Number(t.date.slice(0, 4)))]
  const first = years.reduce((a, b) => Math.min(a, b))
  const last = years.reduce((a, b) => Math.max(a, b))
  return Array.from({ length: last - first + 1 }, (_, i) => {
    const year = String(first + i)
    const { income, expense, balance } = summarize(filterTransactions(transactions, { month: year }))
    return { year, income, expense, net: balance }
  })
}

// Round tick values, lowest first, that cover every value and zero.
export function axisTicks(values) {
  const min = values.reduce((a, b) => Math.min(a, b), 0)
  const max = values.reduce((a, b) => Math.max(a, b), 0)
  const rough = (max - min || 3) / 3
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].find((n) => n * power >= rough) * power
  const first = Math.floor(min / step)
  const last = Math.ceil(max / step) || (min ? 0 : 3)
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step)
}

const compact = new Intl.NumberFormat('id-ID', { notation: 'compact' })

export const formatCompact = (amount) => (isHidden() ? '••' : compact.format(amount))

export const PERIODS = { 7: '7 hari terakhir', month: 'Bulan ini', lastMonth: 'Bulan lalu', year: 'Tahun ini', all: 'Semua' }

// Inclusive dates of a period { preset, from, to }. Empty strings mean no limit.
export function periodRange({ preset, from = '', to = '' }, now = new Date()) {
  const y = now.getFullYear()
  const m = now.getMonth()
  const span = (first, last) => ({ from: today(first), to: today(last) })
  if (preset === '7') return span(new Date(y, m, now.getDate() - 6), now)
  if (preset === 'month') return span(new Date(y, m, 1), new Date(y, m + 1, 0))
  if (preset === 'lastMonth') return span(new Date(y, m - 1, 1), new Date(y, m, 0))
  if (preset === 'year') return span(new Date(y, 0, 1), new Date(y, 11, 31))
  return { from, to }
}

export const periodLabel = ({ preset, from, to }) => PERIODS[preset] ?? `${formatDate(from)} – ${formatDate(to)}`

// Chart points keyed by day (up to 31 days), month (up to 24 months) or year (longer, or no limit).
export function chartSeries(transactions, { from, to }, currentYear) {
  if (!from) return yearlySeries(transactions, currentYear).map(({ year, ...totals }) => ({ key: year, ...totals }))
  const inRange = filterTransactions(transactions, { from, to })
  const [year, month, day] = from.split('-').map(Number)
  const [lastYear, lastMonth] = to.split('-').map(Number)
  const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1
  const months = (lastYear - year) * 12 + lastMonth - month + 1
  const point = (key) => ({ key, ...summarize(filterTransactions(inRange, { month: key })) })
  if (days <= 31) return Array.from({ length: days }, (_, i) => point(today(new Date(year, month - 1, day + i))))
  if (months <= 24) return Array.from({ length: months }, (_, i) => point(monthKey(new Date(year, month - 1 + i, 1))))
  return Array.from({ length: lastYear - year + 1 }, (_, i) => point(String(year + i)))
}

// page starts at 1 and is clamped, so deleting the last row of the last page steps back.
export function paginate(items, page, size) {
  const pages = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(Math.max(1, page), pages)
  return { items: items.slice((current - 1) * size, current * size), page: current, pages }
}

// null when there is no previous value to compare against.
export const percentChange = (current, previous) =>
  previous ? ((current - previous) / previous) * 100 : null

export const formatMonth = (month, options = { month: 'short' }) => {
  const [year, number] = month.split('-').map(Number)
  return new Date(year, number - 1, 1).toLocaleDateString('id-ID', options)
}
