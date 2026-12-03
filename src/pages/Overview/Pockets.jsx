import { useState } from 'react'
import DialogForm from '../../components/DialogForm.jsx'
import Field from '../../components/Field.jsx'
import FormModal from '../../components/FormModal.jsx'
import Menu from '../../components/Menu.jsx'
import PocketOptions from '../../components/PocketOptions.jsx'
import { MAIN_NAME, validateAmount } from '../../lib/pockets.js'
import { formatDate, formatRupiah, today, validatePastDate } from '../../lib/transactions.js'

const AmountField = ({ label, min = 1 }) => (
  <Field label={label}>
    <input name="amount" type="number" inputMode="numeric" min={min} step="1" required />
  </Field>
)

const DateField = ({ value = today() }) => (
  <Field label="Tanggal mulai">
    <input name="date" type="date" defaultValue={value} max={today()} required />
  </Field>
)

const StartDateHint = () => (
  <p className="muted">Tanggal lalu: isi kantong dianggap isi di awal hari itu, dan transaksi sejak tanggal tersebut ikut dihitung.</p>
)

function PocketCard({ pocket, onRefill, onChangeDate, onArchive }) {
  // The open form lives outside the menu, which hides its contents once closed.
  const [form, setForm] = useState(null)
  const close = () => setForm(null)

  return (
    <li>
      <div className="pocket-head">
        <span>{pocket.name}</span>
        <Menu
          label={`Aksi untuk ${pocket.name}`}
          items={[
            { text: 'Isi ulang', onSelect: () => setForm('refill') },
            { text: 'Ubah tanggal', onSelect: () => setForm('date') },
            { text: 'Arsipkan', danger: true, onSelect: onArchive },
          ]}
        />
      </div>
      <strong className={pocket.balance < 0 ? 'expense' : undefined}>{formatRupiah(pocket.balance)}</strong>
      <small>Mulai {formatDate(pocket.date)}</small>
      {form === 'refill' && (
        <FormModal title={`Isi ulang ${pocket.name}`} submitLabel="Isi ulang" action={onRefill} onClose={close}>
          <p className="muted">
            Sisa {formatRupiah(pocket.balance)} kembali ke {MAIN_NAME}, lalu kantong diisi jumlah baru.
          </p>
          <AmountField label="Jumlah baru (Rp)" />
        </FormModal>
      )}
      {form === 'date' && (
        <FormModal title={`Tanggal mulai ${pocket.name}`} submitLabel="Simpan tanggal" action={onChangeDate} onClose={close}>
          <DateField value={pocket.date} />
          <StartDateHint />
        </FormModal>
      )}
    </li>
  )
}

function Pockets({ wallet,onCreate, onSetDate, onMove, onRefill, onArchive, onError }) {
  const balanceOf = (id) => wallet.pockets.find((p) => p.id === id)?.balance ?? wallet.main

  function create(data) {
    const name = data.get('name').trim()
    const amount = Number(data.get('amount'))
    if (!name) return 'Nama kantong wajib diisi.'
    const date = data.get('date')
    return validateAmount(amount, wallet.main, { allowZero: true }) ?? validatePastDate(date) ?? onCreate(name, amount, date)
  }

  function changeDate(pocket, data) {
    const date = data.get('date')
    return validatePastDate(date) ?? onSetDate(pocket.id, date)
  }

  function move(data) {
    const from = data.get('from')
    const to = data.get('to')
    const amount = Number(data.get('amount'))
    if (from === to) return 'Pilih dua kantong yang berbeda.'
    return validateAmount(amount, balanceOf(from)) ?? onMove(from || null, to || null, amount)
  }

  function refill(pocket, data) {
    const amount = Number(data.get('amount'))
    return validateAmount(amount, wallet.main + pocket.balance) ?? onRefill(pocket.id, pocket.balance, amount)
  }

  async function archive(pocket) {
    if (!window.confirm(`Arsipkan kantong "${pocket.name}"? Sisanya kembali ke ${MAIN_NAME}.`)) return
    const failure = await onArchive(pocket.id)
    if (failure) onError(failure)
  }

  return (
    <section className="panel">
      <div className="page-head">
        <h2>Kantong budget</h2>
        <div className="actions">
          {wallet.pockets.length > 0 && (
            <DialogForm trigger="Pindahkan" title="Pindahkan uang" submitLabel="Pindahkan" action={move}>
              <Field label="Dari">
                <select name="from"><PocketOptions wallet={wallet} /></select>
              </Field>
              <Field label="Ke">
                <select name="to" defaultValue={wallet.pockets[0].id}><PocketOptions wallet={wallet} /></select>
              </Field>
              <AmountField label="Jumlah (Rp)" />
            </DialogForm>
          )}
          <DialogForm trigger="Buat kantong" title="Buat kantong" submitLabel="Buat" action={create}>
            <Field label="Nama kantong">
              <input name="name" maxLength={30} placeholder="Uang saku" required />
            </Field>
            <AmountField label={`Isi awal dari ${MAIN_NAME} (Rp)`} min={0} />
            <DateField />
            <StartDateHint />
          </DialogForm>
        </div>
      </div>
      <ul className="pockets">
        <li>
          <span>{MAIN_NAME}</span>
          <strong className={wallet.main < 0 ? 'expense' : undefined}>{formatRupiah(wallet.main)}</strong>
          <small>Kantong utama</small>
        </li>
        {wallet.pockets.map((pocket) => (
          <PocketCard
            key={pocket.id}
            pocket={pocket}
            onRefill={(data) => refill(pocket, data)}
            onChangeDate={(data) => changeDate(pocket, data)}
            onArchive={() => archive(pocket)}
          />
        ))}
      </ul>
    </section>
  )
}

export default Pockets
