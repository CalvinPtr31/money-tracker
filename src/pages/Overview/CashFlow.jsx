import { useState } from 'react'
import Button from '../../components/Button.jsx'
import { formatMonth, formatRupiah } from '../../lib/transactions.js'

const TABS = [
  { key: 'income', label: 'Pemasukan' },
  { key: 'expense', label: 'Pengeluaran' },
  { key: 'net', label: 'Selisih' },
]

function CashFlow({ series }) {
  const [tab, setTab] = useState('income')
  const [selected, setSelected] = useState(series.length - 1)
  const max = Math.max(1, ...series.map((m) => Math.abs(m[tab])))
  const active = series[selected]

  return (
    <section className="panel">
      <h2>Arus kas</h2>
      <div className="tabs">
        {TABS.map(({ key, label }) => (
          <Button key={key} variant="tab" aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</Button>
        ))}
      </div>
      <p className="readout" aria-live="polite">
        {formatMonth(active.month, { month: 'long', year: 'numeric' })}: <strong>{formatRupiah(active[tab])}</strong>
      </p>
      <div className="bars">
        {series.map((m, i) => (
          <Button
            key={m.month}
            variant="column"
            aria-pressed={i === selected}
            aria-label={`${formatMonth(m.month, { month: 'long', year: 'numeric' })}: ${formatRupiah(m[tab])}`}
            onClick={() => setSelected(i)}
            onMouseEnter={() => setSelected(i)}
          >
            <span className="track">
              <span className={m[tab] < 0 ? 'fill negative' : 'fill'} style={{ height: `${(Math.abs(m[tab]) / max) * 100}%` }} />
            </span>
            <span>{formatMonth(m.month)}</span>
          </Button>
        ))}
      </div>
    </section>
  )
}

export default CashFlow
