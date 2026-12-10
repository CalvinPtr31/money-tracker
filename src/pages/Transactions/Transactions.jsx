import { useState } from 'react'
import { useOutletContext } from 'react-router'
import AddTransaction from '../../components/AddTransaction.jsx'
import Button from '../../components/Button.jsx'
import Field from '../../components/Field.jsx'
import Modal from '../../components/Modal.jsx'
import PeriodPicker from '../../components/PeriodPicker.jsx'
import TransactionForm from '../../components/TransactionForm.jsx'
import TransactionList from '../../components/TransactionList.jsx'
import { filterTransactions, paginate, periodLabel, periodRange } from '../../lib/transactions.js'
import Report from './Report.jsx'

const PAGE_SIZE = 10

function Transactions() {
  const { transactions, categories, wallet, pocketNames, add, update, editContext, remove } = useOutletContext()
  const [filter, setFilter] = useState({ query: '', type: '', category: '' })
  const [period, setPeriod] = useState({ preset: 'all' })
  const [showFilter, setShowFilter] = useState(false)
  const [editing, setEditing] = useState(null)
  const [page, setPage] = useState(1)
  const change = (event) => {
    setFilter({ ...filter, [event.target.name]: event.target.value })
    setPage(1)
  }
  const filtered = filterTransactions(transactions, { ...filter, ...periodRange(period) })
  const shown = paginate(filtered, page, PAGE_SIZE)
  const filterLabel = [
    period.preset === 'all' ? 'Semua tanggal' : periodLabel(period),
    { '': 'semua jenis', income: 'pemasukan', expense: 'pengeluaran' }[filter.type],
    filter.category || 'semua kategori',
    filter.query.trim() && `pencarian "${filter.query.trim()}"`,
  ].filter(Boolean).join(', ')

  async function save(transaction, cover) {
    const failure = await update(editing.id, transaction, cover)
    if (!failure) setEditing(null)
    return failure
  }

  const context = editing && editContext(editing.id)

  return (
    <>
      <div className="page-head">
        <h1>Transaksi</h1>
        <AddTransaction wallet={wallet} categories={categories} onAdd={add} />
      </div>
      <section className="panel">
        <div className="page-head">
          <h2>Daftar</h2>
          <div className="actions">
            <button type="button" className="mobile-only" aria-expanded={showFilter} onClick={() => setShowFilter(!showFilter)}>
              Filter{(period.preset !== 'all' || Object.values(filter).some(Boolean)) && ' (aktif)'}
            </button>
            <Button disabled={filtered.length === 0} title="Di jendela cetak, pilih Simpan sebagai PDF" onClick={() => window.print()}>
              Export PDF
            </Button>
          </div>
        </div>
        <div className={showFilter ? 'filters open' : 'filters'}>
          <Field label="Cari">
            <input name="query" type="search" placeholder="Kata kunci" value={filter.query} onChange={change} />
          </Field>
          {/* Not a Field: a label would forward clicks inside the dialog to the button. */}
          <div className="period-field">
            Periode
            <PeriodPicker value={period} onChange={(next) => { setPeriod(next); setPage(1) }} />
          </div>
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
              {categories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </Field>
        </div>
        <TransactionList
          transactions={shown.items}
          pocketNames={pocketNames}
          onEdit={setEditing}
          onDelete={remove}
          emptyText={transactions.length ? 'Tidak ada transaksi yang cocok.' : undefined}
        />
        {shown.pages > 1 && (
          <div className="pager">
            <Button disabled={shown.page === 1} onClick={() => setPage(shown.page - 1)}>Sebelumnya</Button>
            <span className="muted" aria-live="polite">Halaman {shown.page} dari {shown.pages}</span>
            <Button disabled={shown.page === shown.pages} onClick={() => setPage(shown.page + 1)}>Berikutnya</Button>
          </div>
        )}
      </section>
      <Report transactions={filtered} pocketNames={pocketNames} filterLabel={filterLabel} />
      {editing && (
        <Modal label="Ubah transaksi" onClose={() => setEditing(null)}>
          <TransactionForm
            wallet={context.wallet}
            categories={categories}
            initial={editing}
            initialCover={context.cover}
            pocketNames={pocketNames}
            onSubmit={save}
          />
          <Button variant="link" onClick={() => setEditing(null)}>Batal</Button>
        </Modal>
      )}
    </>
  )
}

export default Transactions
