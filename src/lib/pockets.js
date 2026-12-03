import { currentBalance, formatRupiah } from './transactions.js'

// A null pocket id everywhere means the main pocket.
export const MAIN_NAME = 'Pribadi'

function pocketBalance(pocket, transactions, moves) {
  // Only transactions from the pocket's creation onward count, same rule as the balance anchor.
  const spent = currentBalance(
    transactions.filter((t) => t.pocket_id === pocket.id),
    { amount: 0, date: pocket.date, created_at: pocket.created_at },
  )
  return moves.reduce(
    (sum, m) => sum + (m.to_pocket === pocket.id ? m.amount : 0) - (m.from_pocket === pocket.id ? m.amount : 0),
    spent,
  )
}

// Archived pockets are left out, so whatever they held falls back to the main pocket.
export function summarizePockets(transactions, anchor, pockets, moves) {
  const total = currentBalance(transactions, anchor)
  const active = pockets
    .filter((p) => !p.archived)
    .map((p) => ({ ...p, balance: pocketBalance(p, transactions, moves) }))
  const main = total - active.reduce((sum, p) => sum + p.balance, 0)
  return { total, main, pockets: active }
}

// How much of an expense the chosen pocket cannot pay by itself.
export function shortfall({ type, amount, date }, pocket) {
  if (type !== 'expense' || !pocket || date < pocket.date || !(amount > 0)) return 0
  return Math.max(0, amount - Math.max(0, pocket.balance))
}

export function validateAmount(amount, available, { allowZero = false } = {}) {
  if (!Number.isSafeInteger(amount) || amount < 0 || (!allowZero && amount === 0)) {
    return `Jumlah harus bilangan bulat ${allowZero ? '0 atau lebih' : 'lebih dari 0'}.`
  }
  if (amount > Math.max(0, available)) return `Dana tidak cukup. Tersedia ${formatRupiah(Math.max(0, available))}.`
  return null
}
