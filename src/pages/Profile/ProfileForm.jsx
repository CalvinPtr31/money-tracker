import { useState } from 'react'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'

// action(formData) returns a success message, or throws with the message to show.
function ProfileForm({ title, submitLabel, action, children }) {
  const [result, setResult] = useState({})
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy(true)
    setResult({})
    try {
      setResult({ success: await action(data) })
      form.reset()
    } catch (error) {
      setResult({ error: error.message })
    }
    setBusy(false)
  }

  return (
    <Card title={title} onSubmit={handleSubmit}>
      {children}
      <Button type="submit" disabled={busy}>{submitLabel}</Button>
      {result.error && <Alert>{result.error}</Alert>}
      {result.success && <p role="status">{result.success}</p>}
    </Card>
  )
}

export default ProfileForm
