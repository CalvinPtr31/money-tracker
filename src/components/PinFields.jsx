import Field from './Field.jsx'

export function PinInput({ name, label }) {
  return (
    <Field label={label}>
      <input name={name} type="password" inputMode="numeric" autoComplete="off" pattern="\d{6}" maxLength={6} required />
    </Field>
  )
}

export function NewPinFields() {
  return (
    <>
      <PinInput name="pin" label="PIN baru (6 angka)" />
      <PinInput name="repeat" label="Ulangi PIN baru" />
    </>
  )
}
