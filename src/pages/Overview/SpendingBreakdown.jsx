import { formatRupiah } from '../../lib/transactions.js'

const COLORS = ['#f26b29', '#f2b62b', '#ffe096', '#8fb3ff', '#6fd3a8', '#c9a2f5']

function SpendingBreakdown({ categories }) {
  if (categories.length === 0) return <p className="muted">Belum ada pengeluaran bulan ini.</p>

  return (
    <>
      <ul className="legend">
        {categories.map(({ category, amount }, i) => (
          <li key={category}>
            <i style={{ background: COLORS[i % COLORS.length] }} />
            <span>{category}<small>{formatRupiah(amount)}</small></span>
          </li>
        ))}
      </ul>
      <div className="stack" aria-hidden="true">
        {categories.map(({ category, amount }, i) => (
          <span key={category} style={{ flexGrow: amount, background: COLORS[i % COLORS.length] }} />
        ))}
      </div>
    </>
  )
}

export default SpendingBreakdown
