import { useState } from 'react'
import { shortfall, validateAmount } from '../lib/pockets.js'
import { formatDate, formatRupiah, today, validate } from '../lib/transactions.js'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import Card from './Card.jsx'
import Field from './Field.jsx'
import PocketOptions from './PocketOptions.jsx'

// With `initial` the form edits that transaction; `wallet` must then exclude it.
// `draft` only prefills a new one.
function TransactionForm({ wallet, categories, onSubmit, initial, initialCover, pocketNames, draft }) {
  const start = initial ?? draft
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [type, setType] = useState(start?.type ?? 'expense')
  const [amount, setAmount] = useState(String(start?.amount ?? ''))
  const [date, setDate] = useState(start?.date ?? today)
  const [pocketId, setPocketId] = useState(start?.pocket_id ?? '')
  const [coverId, setCoverId] = useState(
    () => wallet.pockets.find((p) => p.id === initialCover?.from_pocket)?.id ?? '',
  )

  const pocket = wallet.pockets.find((p) => p.id === pocketId)
  // An edit that leaves the money untouched keeps the existing cover (see update_transaction).
  const sameMoney =
    initial &&
    type === initial.type &&
    Number(amount) === initial.amount &&
    date === initial.date &&
    pocketId === (initial.pocket_id ?? '')
  const missing = sameMoney ? 0 : shortfall({ type, amount: Number(amount), date }, pocket)
  // An archived pocket is not in the wallet, but the transaction may still belong to it.
  const archivedId = initial?.pocket_id && !wallet.pockets.some((p) => p.id === initial.pocket_id) ? initial.pocket_id : null

  async function handleSubmit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const transaction = {
      type,
      date,
      amount: Number(amount),
      category: values.category,
      note: values.note.trim(),
      pocket_id: pocketId || null,
    }
    // The main pocket may go negative; another pocket must be able to pay the whole shortfall.
    const source = wallet.pockets.find((p) => p.id === coverId)
    const invalid = validate(transaction, categories) ?? (missing && source ? validateAmount(missing, source.balance) : null)
    if (invalid) return setError(invalid)
    setBusy(true)
    const failure = await onSubmit(transaction, { from: coverId || null, amount: missing })
    setBusy(false)
    setError(failure ?? '')
  }

  return (
    <Card title={initial ? 'Ubah transaksi' : 'Tambah transaksi'} onSubmit={handleSubmit}>
      <Field label="Jenis">
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="expense">Pengeluaran</option>
          <option value="income">Pemasukan</option>
        </select>
      </Field>
      <Field label="Jumlah (Rp)">
        <input type="number" inputMode="numeric" min="1" step="1" required value={amount} onChange={(e) => setAmount(e.target.value)} />
      </Field>
      <Field label={type === 'income' ? 'Masuk ke kantong' : 'Ambil dari kantong'}>
        <select
          value={pocketId}
          onChange={(e) => {
            setPocketId(e.target.value)
            setCoverId('')
          }}
        >
          <PocketOptions wallet={wallet} />
          {archivedId && <option value={archivedId}>{pocketNames.get(archivedId)} (diarsipkan)</option>}
        </select>
      </Field>
      {pocket && date && date < pocket.date && (
        <p className="muted" role="status">
          Tanggal ini sebelum tanggal mulai {pocket.name} ({formatDate(pocket.date)}), jadi isi kantong tidak berkurang
          atau bertambah. Ubah tanggal mulai kantong jika perlu.
        </p>
      )}
      {missing > 0 && (
        <Field label={`Kantong ini kurang ${formatRupiah(missing)}. Tutup dari`}>
          <select value={coverId} onChange={(e) => setCoverId(e.target.value)}>
            <PocketOptions wallet={wallet} exclude={pocketId} />
          </select>
        </Field>
      )}
      <Field label="Kategori">
        <select name="category" defaultValue={start?.category}>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </Field>
      <Field label="Tanggal">
        <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="Catatan">
        <input name="note" maxLength={200} defaultValue={start?.note} />
      </Field>
      <Button type="submit" disabled={busy}>Simpan</Button>
      {error && <Alert>{error}</Alert>}
    </Card>
  )
}

export default TransactionForm
