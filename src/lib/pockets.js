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
  // Targets are pockets with a price; they are listed apart from the budget pockets.
  return { total, main, pockets: active.filter((p) => !p.target), targets: active.filter((p) => p.target) }
}

// The wallet as if one transaction and its cover move had never happened, for editing it.
export const walletWithout = (id, transactions, anchor, pockets, moves) =>
  summarizePockets(
    transactions.filter((t) => t.id !== id),
    anchor,
    pockets,
    moves.filter((m) => m.transaction_id !== id),
  )

export function targetProgress({ target, deadline }, saved, now) {
  const remaining = Math.max(0, target - saved)
  const reached = remaining === 0
  const overdue = Boolean(deadline) && !reached && deadline < now
  let perMonth = null
  if (deadline && !reached && !overdue) {
    const [year, month] = deadline.split('-').map(Number)
    const [nowYear, nowMonth] = now.split('-').map(Number)
    perMonth = Math.ceil(remaining / Math.max(1, (year - nowYear) * 12 + month - nowMonth))
  }
  // Rounded down, so 100% only shows once the target is really reached.
  const percent = Math.min(100, Math.floor((Math.max(0, saved) / target) * 100))
  return { percent, remaining, reached, overdue, perMonth }
}

export function validateTarget({ name, target, deadline }, now) {
  if (!name) return 'Nama target wajib diisi.'
  if (!Number.isSafeInteger(target) || target <= 0) return 'Harga harus bilangan bulat lebih dari 0.'
  if (deadline && deadline < now) return 'Tenggat tidak boleh di masa lalu.'
  return null
}

// Moving money between two pockets; '' is the main pocket.
export function validateMove({ from, to, amount }, wallet) {
  if (from === to) return 'Pilih dua kantong yang berbeda.'
  return validateAmount(amount, wallet.pockets.find((p) => p.id === from)?.balance ?? wallet.main)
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
