import { useEffect, useRef, useState } from 'react'
import { checkBiometric, checkPin, getLock, removeLock, setPin } from '../lib/lock.js'
import { supabase } from '../lib/supabase.js'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import Card from './Card.jsx'
import Field from './Field.jsx'
import Layout from './Layout.jsx'
import { NewPinPad, PinPad } from './PinPad.jsx'

function LockScreen({ user, onUnlock }) {
  const [forgot, setForgot] = useState(false)
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const asked = useRef(false)
  const hasBiometric = Boolean(getLock(user.id)?.credentialId)

  // The lock is removed only after the session is gone, so a failed logout cannot open the app.
  async function logout() {
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) return setMessage(`Logout gagal: ${error.message}`)
    removeLock(user.id)
  }

  async function unlockWithBiometric() {
    setMessage('')
    try {
      if (await checkBiometric(user.id)) onUnlock()
    } catch {
      setMessage('Biometrik gagal atau dibatalkan. Masukkan PIN.')
    }
  }

  // Biometric first. Browsers that require a tap reject this, and the keypad button remains.
  useEffect(() => {
    if (asked.current || !hasBiometric) return
    asked.current = true
    unlockWithBiometric()
  })

  async function run(task) {
    setBusy(true)
    setMessage('')
    await task()
    setBusy(false)
  }

  const unlock = (pin) => run(async () => {
    const result = await checkPin(user.id, pin)
    if (result === 'ok') return onUnlock()
    if (result === 'blocked') return logout()
    setMessage('PIN salah.')
  })

  const resetPin = (pin) => run(async () => {
    if (!password) return setMessage('Isi password akun dulu, lalu masukkan PIN baru.')
    const { error } = await supabase.auth.signInWithPassword({ email: user.email, password })
    if (error) return setMessage(error.code === 'invalid_credentials' ? 'Password salah.' : error.message)
    await setPin(user.id, pin)
    onUnlock()
  })

  function showForgot(value) {
    setForgot(value)
    setPassword('')
    setMessage('')
  }

  return (
    <Layout>
      <Card title={forgot ? 'Ganti PIN' : 'Masukkan PIN'} onSubmit={(event) => event.preventDefault()}>
        {forgot ? (
          <>
            <Field label="Password akun">
              <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </Field>
            <NewPinPad onComplete={resetPin} disabled={busy} />
          </>
        ) : (
          <PinPad
            label="PIN"
            onComplete={unlock}
            disabled={busy}
            extra={hasBiometric && <Button aria-label="Buka dengan biometrik" onClick={unlockWithBiometric}>Biometrik</Button>}
          />
        )}
        {message && <Alert>{message}</Alert>}
        <Button variant="link" onClick={() => showForgot(!forgot)}>{forgot ? 'Kembali' : 'Lupa PIN?'}</Button>
        {/* Also the way out for a forgotten password: the login page can email a reset link. */}
        <Button variant="link" onClick={logout}>Logout</Button>
      </Card>
    </Layout>
  )
}

export default LockScreen
