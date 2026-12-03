import { formatMonth, formatRupiah } from '../../lib/transactions.js'

const WIDTH = 600
const HEIGHT = 120

function TrendChart({ series }) {
  const max = Math.max(1, ...series.map((m) => m.income))
  const points = series
    .map((m, i) => `${((i + 0.5) / series.length) * WIDTH},${HEIGHT - 4 - (m.income / max) * (HEIGHT - 12)}`)
    .join(' ')
  const label = series.map((m) => `${formatMonth(m.month)} ${formatRupiah(m.income)}`).join(', ')
  const first = points.split(',')[0]
  const last = points.split(' ').at(-1).split(',')[0]

  return (
    <figure className="trend">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" role="img" aria-label={`Pemasukan: ${label}`}>
        <polygon points={`${first},${HEIGHT} ${points} ${last},${HEIGHT}`} />
        <polyline points={points} />
      </svg>
      <div className="axis" aria-hidden="true">
        {series.map((m) => <span key={m.month}>{formatMonth(m.month)}</span>)}
      </div>
    </figure>
  )
}

export default TrendChart
