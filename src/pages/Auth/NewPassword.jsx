import { useState } from 'react'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import Field from '../../components/Field.jsx'
import Layout from '../../components/Layout.jsx'
import { validateNewPassword } from '../../lib/profile.js'
import { supabase } from '../../lib/supabase.js'

// Shown after the user opens the reset link from their email.
function NewPassword() {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const invalid = validateNewPassword(values)
    if (invalid) return setMessage(invalid)
    setBusy(true)
    setMessage('')
    const { error } = await supabase.auth.updateUser({ password: values.next })
    setBusy(false)
    // On success the USER_UPDATED event closes this screen.
    if (error) setMessage(error.message)
  }

  return (
    <Layout>
      <Card title="Password baru" onSubmit={handleSubmit}>
        <Field label="Password baru">
          <input name="next" type="password" autoComplete="new-password" minLength={6} required />
        </Field>
        <Field label="Ulangi password baru">
          <input name="repeat" type="password" autoComplete="new-password" minLength={6} required />
        </Field>
        <Button type="submit" disabled={busy}>Simpan password</Button>
        {message && <Alert>{message}</Alert>}
        <Button variant="link" onClick={() => supabase.auth.signOut()}>Batal</Button>
      </Card>
    </Layout>
  )
}

export default NewPassword
