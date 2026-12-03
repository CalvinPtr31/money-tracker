import Field from '../../components/Field.jsx'
import { today, validateBalance } from '../../lib/transactions.js'
import DialogForm from '../../components/DialogForm.jsx'

function SetBalance({ onSave }) {
  function save(data) {
    const amount = Number(data.get('amount'))
    const date = data.get('date')
    return validateBalance(amount, date) ?? onSave(amount, date)
  }

  return (
    <DialogForm trigger="Atur saldo" title="Atur saldo" submitLabel="Simpan saldo" action={save}>
      <p className="muted">
        Hari ini: isi uang yang Anda pegang sekarang. Tanggal lalu: isi saldo di awal hari itu, dan semua
        transaksi sejak tanggal tersebut ikut dihitung.
      </p>
      <Field label="Saldo (Rp)">
        <input name="amount" type="number" inputMode="numeric" min="0" step="1" required />
      </Field>
      <Field label="Tanggal">
        <input name="date" type="date" defaultValue={today()} max={today()} required />
      </Field>
    </DialogForm>
  )
}

export default SetBalance
