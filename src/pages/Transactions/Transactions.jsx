import { useState } from 'react'
import { useOutletContext } from 'react-router'
import AddTransaction from '../../components/AddTransaction.jsx'
import Field from '../../components/Field.jsx'
import TransactionList from '../../components/TransactionList.jsx'
import { CATEGORIES, filterTransactions } from '../../lib/transactions.js'

function Transactions() {
  const { transactions, wallet, pocketNames, add, remove } = useOutletContext()
  const [filter, setFilter] = useState({ month: '', type: '', category: '' })
  const [showFilter, setShowFilter] = useState(false)
  const change =(event) => setFilter({ ...filter, [event.target.name]: event.target.value })

  return (
    <>
      <div className="page-head">
        <h1>Transaksi</h1>
        <AddTransaction wallet={wallet} onAdd={add} />
      </div>
      <section className="panel">
        <div className="page-head">
          <h2>Daftar</h2>
          <button type="button" className="mobile-only" aria-expanded={showFilter} onClick={() => setShowFilter(!showFilter)}>
            Filter{Object.values(filter).some(Boolean) && ' (aktif)'}
          </button>
        </div>
        <div className={showFilter ? 'filters open' : 'filters'}>
          <Field label="Bulan">
            <input name="month" type="month" value={filter.month} onChange={change} />
          </Field>
          <Field label="Jenis">
            <select name="type" value={filter.type} onChange={change}>
              <option value="">Semua</option>
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>
          </Field>
          <Field label="Kategori">
            <select name="category" value={filter.category} onChange={change}>
              <option value="">Semua</option>
              {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          </Field>
        </div>
        <TransactionList
          transactions={filterTransactions(transactions, filter)}
          pocketNames={pocketNames}
          onDelete={remove}
          emptyText={transactions.length ? 'Tidak ada transaksi yang cocok.' : undefined}
        />
      </section>
    </>
  )
}

export default Transactions
