import { useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import AddTransaction from '../../components/AddTransaction.jsx'
import TransactionList from '../../components/TransactionList.jsx'
import { isHidden, setHidden } from '../../lib/privacy.js'
import {
  expenseByCategory,
  filterTransactions,
  formatRupiah,
  monthlySeries,
  percentChange,
  today,
} from '../../lib/transactions.js'
import AllowanceCard from './AllowanceCard.jsx'
import Balance from './Balance.jsx'
import CashFlow from './CashFlow.jsx'
import Pockets from './Pockets.jsx'
import SpendingBreakdown from './SpendingBreakdown.jsx'
import TrendChart from './TrendChart.jsx'

function Change({ value, goodWhenUp }) {
  if (value === null) return null
  const good = value >= 0 === goodWhenUp
  return (
    <span className={`change ${good ? 'income' : 'expense'}`} title="Dibanding bulan lalu">
      {value >= 0 ? '+' : '−'}{Math.abs(value).toLocaleString('id-ID', { maximumFractionDigits: 1 })}% {value >= 0 ? '↑' : '↓'}
    </span>
  )
}

function Overview({ user }) {
  const { transactions, categories, anchor, wallet, pocketNames, add, setBalance, createPocket, setPocketDate, movePocket, refillPocket, archivePocket, setError } =
    useOutletContext()
  // State here so every amount on the page re-renders when the eye is clicked.
  const [hidden, setHide] = useState(isHidden)
  const toggleHidden = () => {
    setHidden(!hidden)
    setHide(!hidden)
  }
  const month = today().slice(0, 7)
  const series = monthlySeries(transactions, month, 12)
  const [previous, current] = series.slice(-2)

  return (
    <>
      <div className="page-head">
        <h1>Ringkasan</h1>
        <AddTransaction wallet={wallet} categories={categories} onAdd={add} onMove={movePocket} withAssistant />
      </div>
      <Balance total={wallet.total} anchorDate={anchor?.date} onSave={setBalance} hidden={hidden} onToggleHidden={toggleHidden} />
      {user.user_metadata?.allowance && (
        <AllowanceCard data={{ allowance: user.user_metadata.allowance, wallet, transactions }} />
      )}
      <Pockets
        wallet={wallet}
        onCreate={createPocket}
        onSetDate={setPocketDate}
        onMove={movePocket}
        onRefill={refillPocket}
        onArchive={archivePocket}
        onError={setError}
      />
      <div className="panels">
        <section className="panel">
          <h2>Pemasukan bulan ini</h2>
          <p className="figure">
            {formatRupiah(current.income)}
            <Change value={percentChange(current.income, previous.income)} goodWhenUp />
          </p>
          <TrendChart series={series.slice(-6)} />
        </section>
        <section className="panel">
          <h2>Pengeluaran bulan ini</h2>
          <p className="figure">
            {formatRupiah(current.expense)}
            <Change value={percentChange(current.expense, previous.expense)} goodWhenUp={false} />
          </p>
          <SpendingBreakdown categories={expenseByCategory(filterTransactions(transactions, { month }))} />
        </section>
      </div>
      <CashFlow transactions={transactions} categories={categories} />
      <section className="panel">
        <div className="page-head">
          <h2>Transaksi terakhir</h2>
          <Link to="/transaksi">Lihat semua</Link>
        </div>
        <TransactionList transactions={transactions.slice(0, 5)} pocketNames={pocketNames} />
      </section>
    </>
  )
}

export default Overview
