import { useState } from 'react'
import Button from '../../components/Button.jsx'
import Field from '../../components/Field.jsx'
import PeriodPicker from '../../components/PeriodPicker.jsx'
import {
  chartSeries,
  filterTransactions,
  formatDate,
  formatMonth,
  formatRupiah,
  periodRange,
  today,
} from '../../lib/transactions.js'
import LineChart from './LineChart.jsx'

const TABS = [
  { key: 'income', label: 'Pemasukan' },
  { key: 'expense', label: 'Pengeluaran' },
]

// A point key is a day, a month or a year; its length tells which.
const labels = (key) => {
  if (key.length === 10) return { short: String(Number(key.slice(8))), long: formatDate(key) }
  if (key.length === 7) return { short: formatMonth(key), long: formatMonth(key, { month: 'long', year: 'numeric' }) }
  return { short: key, long: key }
}

function CashFlow({ transactions, categories }) {
  const now = today()
  const [tab, setTab] = useState('expense')
  const [period, setPeriod] = useState({ preset: 'month' })
  const [selected, setSelected] = useState(null)
  const [category, setCategory] = useState('')

  const shown = filterTransactions(transactions, { category })
  const series = chartSeries(shown, periodRange(period), now.slice(0, 4)).map((s) => ({ ...s, ...labels(s.key) }))
  const current = now.slice(0, series[0].key.length)
  // Falls back to the current period, or to the last point when another range is shown.
  const active =
    series.find((s) => s.key === selected) ??
    series.find((s) => s.key === current) ??
    series.at(-1)

  return (
    <section className="panel">
      <div className="page-head">
        <h2>Arus kas</h2>
        <PeriodPicker value={period} onChange={setPeriod} suffix={category}>
          <Field label="Kategori">
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Semua</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
        </PeriodPicker>
      </div>
      <div className="tabs">
        {TABS.map(({ key, label }) => (
          <Button key={key} variant="tab" aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</Button>
        ))}
      </div>
      <p className="readout" aria-live="polite">
        {active.long}: <strong>{formatRupiah(active[tab])}</strong>
      </p>
      <LineChart
        points={series.map((s) => ({ key: s.key, short: s.short, long: s.long, value: s.key > current ? null : s[tab] }))}
        activeKey={active.key}
        onSelect={setSelected}
        tone={tab}
        dense={series.length > 12}
      />
    </section>
  )
}

export default CashFlow
