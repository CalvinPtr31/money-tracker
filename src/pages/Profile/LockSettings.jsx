import { useEffect, useState } from 'react'
import Alert from '../../components/Alert.jsx'
import FormModal from '../../components/FormModal.jsx'
import { NewPinFields, PinInput } from '../../components/PinFields.jsx'
import { biometricAvailable, checkPin, disableBiometric, enableBiometric, getLock, removeLock, setPin, validatePin } from '../../lib/lock.js'

function LockSettings({ user }) {
  const [lock, setLock] = useState(() => getLock(user.id))
  const [open, setOpen] = useState(false)
  const [canUseBiometric, setCanUseBiometric] = useState(false)
  const [error, setError] = useState('')
  const refresh = () => setLock(getLock(user.id))

  useEffect(() => {
    biometricAvailable().then(setCanUseBiometric)
  }, [])

  async function submit(data) {
    const values = Object.fromEntries(data)
    if (lock) {
      const result = await checkPin(user.id, values.pin)
      if (result === 'blocked') return 'Terlalu banyak percobaan. Muat ulang aplikasi, lalu pilih Lupa PIN.'
      if (result !== 'ok') return 'PIN salah.'
      removeLock(user.id)
    } else {
      const invalid = validatePin(values)
      if (invalid) return invalid
      await setPin(user.id, values.pin)
    }
    refresh()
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
        <input type="checkbox" role="switch" checked={Boolean(lock)} onChange={() => setOpen(true)} />
      </label>
      {lock && canUseBiometric && (
        <label className="menu-link switch">
          Buka dengan sidik jari atau wajah
          <input type="checkbox" role="switch" checked={Boolean(lock.credentialId)} onChange={toggleBiometric} />
        </label>
      )}
      {error && <Alert>{error}</Alert>}
      {open && (
        <FormModal
          title={lock ? 'Matikan kunci' : 'Buat PIN'}
          submitLabel={lock ? 'Matikan' : 'Simpan PIN'}
          action={submit}
          onClose={() => setOpen(false)}
        >
          {lock ? <PinInput name="pin" label="PIN sekarang" /> : <NewPinFields />}
        </FormModal>
      )}
    </>
  )
}

export default LockSettings
