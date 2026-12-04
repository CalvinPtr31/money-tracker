import { useState } from 'react'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import Field from '../../components/Field.jsx'
import FormModal from '../../components/FormModal.jsx'
import PocketOptions from '../../components/PocketOptions.jsx'
import { validateAllowance } from '../../lib/assistant.js'
import { supabase } from '../../lib/supabase.js'
import { today } from '../../lib/transactions.js'

// Kept in the account's metadata, so every device sees the same allowance.
const store = async (allowance) => (await supabase.auth.updateUser({ data: { allowance } })).error?.message

function AllowanceSettings({ wallet, allowance }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const now = new Date()
  const nextWeek = today(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 6))
  const pocket = wallet.pockets.some((p) => p.id === allowance?.pocket) ? allowance.pocket : ''

  async function save(data) {
    const manual = data.get('manual')
    const next = { pocket: data.get('pocket') || null, until: data.get('until'), manual: manual ? Number(manual) : null }
    return validateAllowance(next) ?? (await store(next))
  }

  return (
    <>
      <div className="actions">
        <Button onClick={() => setOpen(true)}>Atur jatah harian</Button>
        {allowance && <Button variant="link" onClick={async () => setError((await store(null)) ?? '')}>Kembalikan ke bawaan</Button>}
      </div>
      {error && <Alert>{error}</Alert>}
      {open && (
        <FormModal title="Atur jatah harian" submitLabel="Simpan jatah" action={save} onClose={() => setOpen(false)}>
          <Field label="Sumber kantong">
            <select name="pocket" defaultValue={pocket}>
              <PocketOptions wallet={wallet} />
            </select>
          </Field>
          <Field label="Sampai tanggal (termasuk)">
            <input name="until" type="date" required min={today()} defaultValue={allowance?.until >= today() ? allowance.until : nextWeek} />
          </Field>
          <Field label="Jatah per hari (kosong = dibagi otomatis)">
            <input name="manual" type="number" inputMode="numeric" min="1" step="1" defaultValue={allowance?.manual ?? ''} />
          </Field>
        </FormModal>
      )}
    </>
  )
}

export default AllowanceSettings
