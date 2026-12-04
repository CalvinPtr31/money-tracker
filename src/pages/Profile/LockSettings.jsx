import { useEffect, useState } from 'react'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import Modal from '../../components/Modal.jsx'
import { NewPinPad, PinPad } from '../../components/PinPad.jsx'
import { biometricAvailable, checkPin, disableBiometric, enableBiometric, getLock, removeLock, setPin } from '../../lib/lock.js'

function LockSettings({ user }) {
  const [lock, setLock] = useState(() => getLock(user.id))
  const [open, setOpen] = useState(false)
  const [canUseBiometric, setCanUseBiometric] = useState(false)
  const [error, setError] = useState('')
  const [pinError, setPinError] = useState('')
  const [busy, setBusy] = useState(false)
  const refresh = () => setLock(getLock(user.id))

  useEffect(() => {
    biometricAvailable().then(setCanUseBiometric)
  }, [])

  function show(value) {
    setOpen(value)
    setPinError('')
  }

  // Returns an error message, or nothing on success.
  async function apply(pin) {
    if (!lock) return setPin(user.id, pin)
    const result = await checkPin(user.id, pin)
    if (result === 'blocked') return 'Terlalu banyak percobaan. Muat ulang aplikasi, lalu pilih Lupa PIN.'
    if (result !== 'ok') return 'PIN salah.'
    removeLock(user.id)
  }

  async function submit(pin) {
    setBusy(true)
    const failure = await apply(pin)
    setBusy(false)
    if (failure) return setPinError(failure)
    refresh()
    show(false)
  }

  async function toggleBiometric(event) {
    setError('')
    try {
      if (event.target.checked) await enableBiometric(user.id, user.email)
      else disableBiometric(user.id)
    } catch {
      setError('Biometrik gagal atau dibatalkan.')
    }
    refresh()
  }

  return (
    <>
      <label className="menu-link switch">
        Kunci dengan PIN
        <input type="checkbox" role="switch" checked={Boolean(lock)} onChange={() => show(true)} />
      </label>
      {lock && canUseBiometric && (
        <label className="menu-link switch">
          Buka dengan sidik jari atau wajah
          <input type="checkbox" role="switch" checked={Boolean(lock.credentialId)} onChange={toggleBiometric} />
        </label>
      )}
      {error && <Alert>{error}</Alert>}
      {open && (
        <Modal label={lock ? 'Matikan kunci' : 'Buat PIN'} onClose={() => show(false)}>
          <div className="card">
            <h2>{lock ? 'Matikan kunci' : 'Buat PIN'}</h2>
            {lock ? <PinPad label="PIN sekarang" onComplete={submit} disabled={busy} /> : <NewPinPad onComplete={submit} disabled={busy} />}
            {pinError && <Alert>{pinError}</Alert>}
          </div>
          <Button variant="link" onClick={() => show(false)}>Batal</Button>
        </Modal>
      )}
    </>
  )
}

export default LockSettings
