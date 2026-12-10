import { useState } from 'react'
import { periodLabel, PERIODS, periodRange } from '../lib/transactions.js'
import Button from './Button.jsx'
import Field from './Field.jsx'
import Modal from './Modal.jsx'

// value: { preset, from, to }. children are extra filters shown in the same dialog.
function PeriodPicker({ value, onChange, suffix, children }) {
  const [open, setOpen] = useState(false)
  const [range, setRange] = useState({ from: '', to: '' })

  function show() {
    setRange(periodRange(value))
    setOpen(true)
  }

  function pick(period) {
    onChange(period)
    setOpen(false)
  }

  function submit(event) {
    event.preventDefault()
    pick({ preset: 'custom', ...range })
  }

  return (
    <>
      <Button aria-haspopup="dialog" onClick={show}>
        {[periodLabel(value), suffix].filter(Boolean).join(' · ')} ▾
      </Button>
      {open && (
        <Modal label="Pilih periode" onClose={() => setOpen(false)}>
          <div className="card period">
            {children}
            <div className="presets">
              {Object.entries(PERIODS).map(([preset, label]) => (
                <Button key={preset} aria-pressed={value.preset === preset} onClick={() => pick({ preset })}>{label}</Button>
              ))}
            </div>
            <form onSubmit={submit}>
              <Field label="Dari">
                <input type="date" required value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
              </Field>
              <Field label="Sampai">
                <input type="date" required min={range.from} value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
              </Field>
              <Button type="submit">Terapkan rentang</Button>
            </form>
            <Button variant="link" onClick={() => setOpen(false)}>Tutup</Button>
          </div>
        </Modal>
      )}
    </>
  )
}

export default PeriodPicker
