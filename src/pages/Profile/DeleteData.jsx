import { useState } from 'react'
import { Link } from 'react-router'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import Field from '../../components/Field.jsx'
import Icon from '../../components/Icon.jsx'
import { deleteEverything } from '../../lib/deletion.js'
import { supabase } from '../../lib/supabase.js'

const CHOICES = [
  { key: 'data', label: 'Hapus data', detail: 'Transaksi, kantong, target, saldo, dan kategori dihapus. Akun dan foto tetap ada.' },
  { key: 'account', label: 'Hapus akun', detail: 'Semua data, foto profil, dan akun login dihapus.' },
]

function DeleteData({ user }) {
  const [choice, setChoice] = useState('data')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { label } = CHOICES.find((c) => c.key === choice)

  async function handleSubmit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    const failure = await deleteEverything(supabase, user, choice, values, () =>
      window.confirm(`${label} sekarang? Tindakan ini tidak bisa dibatalkan.`),
    )
    if (failure === undefined) {
      // A full reload drops every piece of loaded data.
      window.location.assign('/')
      return
    }
    setBusy(false)
    setError(failure)
  }

  return (
    <>
      <Link to="/profil" className="back">
        <Icon name="left" /> Kembali
      </Link>
      <h1>Hapus data atau akun</h1>
      <section className="panel">
        <Card title="Pilih yang dihapus" onSubmit={handleSubmit}>
          {CHOICES.map((c) => (
            <label key={c.key} className="choice">
              <input type="radio" name="choice" checked={choice === c.key} onChange={() => setChoice(c.key)} />
              <span>
                <strong>{c.label}</strong>
                <small className="muted">{c.detail}</small>
              </span>
            </label>
          ))}
          <p className="expense">Tidak bisa dibatalkan. Export PDF dulu di halaman Transaksi bila perlu cadangan.</p>
          <Field label="Password">
            <input name="password" type="password" autoComplete="current-password" required />
          </Field>
          <Field label="Ketik HAPUS untuk konfirmasi">
            <input name="confirm" autoComplete="off" required />
          </Field>
          <Button type="submit" disabled={busy}>{label}</Button>
          {error && <Alert>{error}</Alert>}
        </Card>
      </section>
    </>
  )
}

export default DeleteData
