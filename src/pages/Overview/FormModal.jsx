import { useState } from 'react'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import Modal from '../../components/Modal.jsx'

// A form in a modal. action(formData) returns an error message, or nothing on success.
function FormModal({ title, submitLabel, action, onClose, children }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setBusy(true)
    const failure = await action(data)
    setBusy(false)
    if (failure) setError(failure)
    else onClose()
  }

  return (
    <Modal label={title} onClose={onClose}>
      <Card title={title} onSubmit={handleSubmit}>
        {children}
        <Button type="submit" disabled={busy}>{submitLabel}</Button>
        {error && <Alert>{error}</Alert>}
      </Card>
      <Button variant="link" onClick={onClose}>Batal</Button>
    </Modal>
  )
}

export default FormModal
