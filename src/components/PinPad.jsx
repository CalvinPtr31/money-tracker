import { useEffect, useState } from 'react'
import { PIN_LENGTH, newPinStep, pressDigit } from '../lib/lock.js'
import Alert from './Alert.jsx'
import Button from './Button.jsx'

const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3']

// onComplete(pin) runs after the sixth digit. extra fills the key left of 0.
export function PinPad({ label, onComplete, extra, disabled }) {
  const [pin, setPin] = useState('')

  function press(digit) {
    if (disabled) return
    const { typed, done } = pressDigit(pin, digit)
    setPin(typed)
    if (done) onComplete(done)
  }

  const erase = () => setPin(pin.slice(0, -1))

  useEffect(() => {
    // Physical keyboards work too, except while typing in a text field.
    const onKey = (event) => {
      if (event.target.tagName === 'INPUT' || event.ctrlKey || event.metaKey) return
      if (/^\d$/.test(event.key)) press(event.key)
      else if (event.key === 'Backspace') erase()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const digit = (value) => <Button key={value} disabled={disabled} onClick={() => press(value)}>{value}</Button>

  return (
    <div className="pinpad" role="group" aria-label={label}>
      <p className="muted">{label}</p>
      <div className="pin-dots" role="status" aria-label={`${pin.length} dari ${PIN_LENGTH} angka terisi`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => <span key={i} className={i < pin.length ? 'filled' : ''} />)}
      </div>
      <div className="pin-keys">
        {KEYS.map(digit)}
        {extra || <span />}
        {digit('0')}
        <Button disabled={disabled || !pin} aria-label="Hapus angka" onClick={erase}>⌫</Button>
      </div>
    </div>
  )
}

// Asks for a new PIN twice, then calls onComplete(pin).
export function NewPinPad({ onComplete, disabled }) {
  const [first, setFirst] = useState('')
  const [error, setError] = useState('')

  function complete(pin) {
    const step = newPinStep(first, pin)
    setFirst(step.first)
    setError(step.error ?? '')
    if (step.done) onComplete(step.done)
  }

  return (
    <>
      <PinPad key={first ? 'repeat' : 'new'} label={first ? 'Ulangi PIN baru' : 'PIN baru (6 angka)'} onComplete={complete} disabled={disabled} />
      {error && <Alert>{error}</Alert>}
    </>
  )
}
