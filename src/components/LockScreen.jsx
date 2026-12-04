import { useState } from 'react'
import { checkBiometric, checkPin, getLock, removeLock, setPin, validatePin } from '../lib/lock.js'
import { supabase } from '../lib/supabase.js'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import Card from './Card.jsx'
import Field from './Field.jsx'
import Layout from './Layout.jsx'
import { NewPinFields, PinInput } from './PinFields.jsx'

function LockScreen({ user, onUnlock }) {
  const [forgot, setForgot] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  // The lock is removed only after the session is gone, so a failed logout cannot open the app.
  async function logout() {
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) return setMessage(`Logout gagal: ${error.message}`)
    removeLock(user.id)
  }

  async function unlock(data) {
    const result = await checkPin(user.id, data.pin)
    if (result === 'ok') return onUnlock()
    if (result === 'blocked') return logout()
    setMessage('PIN salah.')
  }

  async function resetPin(data) {
    const invalid = validatePin(data)
    if (invalid) return setMessage(invalid)
    const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: data.password })
    if (error) return setMessage(error.code === 'invalid_credentials' ? 'Password salah.' : error.message)
    await setPin(user.id, data.pin)
    onUnlock()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setBusy(true)
    setMessage('')
    await (forgot ? resetPin(data) : unlock(data))
    form.reset()
    setBusy(false)
  }

  async function useBiometric() {
    setMessage('')
    try {
      if (await checkBiometric(user.id)) onUnlock()
    } catch {
      setMessage('Biometrik gagal atau dibatalkan. Masukkan PIN.')
    }
  }

  function showForgot(value) {
    setForgot(value)
    setMessage('')
  }

  return (
    <Layout>
      <Card key={String(forgot)} title={forgot ? 'Ganti PIN' : 'Masukkan PIN'} onSubmit={handleSubmit}>
        {forgot ? (
          <>
            <Field label="Password akun">
              <input name="password" type="password" autoComplete="current-password" required />
            </Field>
            <NewPinFields />
          </>
        ) : (
          <PinInput name="pin" label="PIN" />
        )}
        <Button type="submit" disabled={busy}>{forgot ? 'Simpan PIN baru' : 'Buka'}</Button>
        {!forgot && getLock(user.id)?.credentialId && <Button onClick={useBiometric}>Buka dengan biometrik</Button>}
        {message && <Alert>{message}</Alert>}
        <Button variant="link" onClick={() => showForgot(!forgot)}>{forgot ? 'Kembali' : 'Lupa PIN?'}</Button>
        {/* Also the way out for a forgotten password: the login page can email a reset link. */}
        <Button variant="link" onClick={logout}>Logout</Button>
      </Card>
    </Layout>
  )
}

export default LockScreen
