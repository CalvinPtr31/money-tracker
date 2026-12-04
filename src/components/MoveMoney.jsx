import { validateMove } from '../lib/pockets.js'
import Field from './Field.jsx'
import FormModal from './FormModal.jsx'
import PocketOptions from './PocketOptions.jsx'

function MoveMoney({ wallet, onMove, onClose }) {
  function move(data) {
    const values = { from: data.get('from'), to: data.get('to'), amount: Number(data.get('amount')) }
    return validateMove(values, wallet) ?? onMove(values.from || null, values.to || null, values.amount)
  }

  return (
    <FormModal title="Pindahkan uang" submitLabel="Pindahkan" action={move} onClose={onClose}>
      <Field label="Dari">
        <select name="from"><PocketOptions wallet={wallet} /></select>
      </Field>
      <Field label="Ke">
        <select name="to" defaultValue={wallet.pockets[0].id}><PocketOptions wallet={wallet} /></select>
      </Field>
      <Field label="Jumlah (Rp)">
        <input name="amount" type="number" inputMode="numeric" min="1" step="1" required />
      </Field>
    </FormModal>
  )
}

export default MoveMoney
