import { useState } from 'react'
import Button from '../../components/Button.jsx'
import {
  dailySeries,
  filterTransactions,
  formatDate,
  formatMonth,
  formatRupiah,
  monthlySeries,
  monthOptions,
  summarize,
  today,
  yearlySeries,
} from '../../lib/transactions.js'
import LineChart from './LineChart.jsx'

const TABS = [
  { key: 'income', label: 'Pemasukan' },
  { key: 'expense', label: 'Pengeluaran' },
]

const MODES = [
  { key: 'day', label: 'Harian' },
  { key: 'month', label: 'Bulanan' },
  { key: 'year', label: 'Tahunan' },
]

function CashFlow({ transactions, categories }) {
  const now = today()
  const currentMonth = now.slice(0, 7)
  const currentYear = currentMonth.slice(0, 4)
  const [tab, setTab] = useState('expense')
  const [mode, setMode] = useState('month')
  const [year, setYear] = useState(currentYear)
  const [month, setMonth] = useState(currentMonth)
  const [selected, setSelected] = useState(null)
  const [category, setCategory] = useState('')

  const years = yearlySeries(transactions, currentYear)
  const shown = filterTransactions(transactions, { category })
  const view = {
    day: {
      current: now,
      series: () =>
        dailySeries(shown, month).map((d) => ({
          ...d,
          key: d.day,
          short: String(Number(d.day.slice(8))),
          long: formatDate(d.day),
        })),
    },
    month: {
      current: currentMonth,
      series: () =>
        monthlySeries(shown, `${year}-12`, 12).map((m) => ({
          ...m,
          key: m.month,
          short: formatMonth(m.month),
          long: formatMonth(m.month, { month: 'long', year: 'numeric' }),
        })),
    },
    year: {
      current: currentYear,
      series: () => years.map(({ year }) => ({ key: year, short: year, long: year, ...summarize(filterTransactions(shown, { month: year })) })),
    },
  }[mode]
  const series = view.series()
  // Falls back to the current period, or to the last bar when another range is shown.
  const active =
    series.find((s) => s.key === selected) ??
    series.find((s) => s.key === view.current) ??
    series.at(-1)

  // Narrow and wide screens differ only in the label of the "all" option.
  const categorySelect = (allLabel, className) => (
    <select className={className} aria-label="Kategori" value={category} onChange={(e) => setCategory(e.target.value)}>
      <option value="">{allLabel}</option>
      {categories.map((c) => <option key={c}>{c}</option>)}
    </select>
  )

  return (
    <section className="panel">
      <div className="page-head">
        <h2>Arus kas</h2>
        <div className="chart-controls">
          <div className="tabs modes">
            {MODES.map(({ key, label }) => (
              <Button key={key} variant="tab" aria-pressed={mode === key} onClick={() => setMode(key)}>{label}</Button>
            ))}
          </div>
          <div className="chart-filters">
            <select className="mobile-only" aria-label="Periode" value={mode} onChange={(e) => setMode(e.target.value)}>
              {MODES.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
            </select>
            {mode === 'day' && (
              // An emptied month input is ignored, so the chart always has a month.
              <>
                <input className="desktop-only" type="month" aria-label="Bulan" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
                <select className="mobile-only" aria-label="Bulan" value={month} onChange={(e) => setMonth(e.target.value)}>
                  {monthOptions(transactions, currentMonth, month).map((m) => (
                    <option key={m} value={m}>{formatMonth(m, { month: 'short', year: 'numeric' })}</option>
                  ))}
                </select>
              </>
            )}
            {mode === 'month' && (
              <select aria-label="Tahun" value={year} onChange={(e) => setYear(e.target.value)}>
                {years.map((y) => <option key={y.year}>{y.year}</option>)}
              </select>
            )}
            {categorySelect('Semua kategori', 'desktop-only')}
            {categorySelect('Semua', 'mobile-only')}
          </div>
        </div>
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
        points={series.map((s) => ({ key: s.key, short: s.short, long: s.long, value: s.key > view.current ? null : s[tab] }))}
        activeKey={active.key}
        onSelect={setSelected}
        tone={tab}
        dense={mode === 'day'}
      />
    </section>
  )
}

export default CashFlow
