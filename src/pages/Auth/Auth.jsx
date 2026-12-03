import { useState } from 'react'
import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import Field from '../../components/Field.jsx'
import Layout from '../../components/Layout.jsx'
import { supabase } from '../../lib/supabase.js'

function Auth() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const { username, ...credentials } = Object.fromEntries(new FormData(event.currentTarget))
    if (isSignUp && !username.trim()) return setMessage('Username wajib diisi.')
    setBusy(true)
    setMessage('')
    const { data, error } = isSignUp
      ? await supabase.auth.signUp({ ...credentials, options: { data: { username: username.trim() } } })
      : await supabase.auth.signInWithPassword(credentials)
    setBusy(false)
    if (error) setMessage(error.message)
    else if (isSignUp && !data.session) setMessage('Cek email Anda untuk konfirmasi, lalu login.')
  }

  return (
    <Layout>
      <Card title={isSignUp ? 'Daftar' : 'Login'} onSubmit={handleSubmit}>
        {isSignUp && (
          <Field label="Username">
            <input name="username" autoComplete="nickname" maxLength={30} required />
          </Field>
        )}
        <Field label="Email">
          <input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password">
          <input
            name="password"
            type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            minLength={6}
            required
          />
        </Field>
        <Button type="submit" disabled={busy}>{isSignUp ? 'Daftar' : 'Login'}</Button>
        {message && <Alert>{message}</Alert>}
        <Button variant="link" onClick={() => { setIsSignUp(!isSignUp); setMessage('') }}>
          {isSignUp ? 'Sudah punya akun? Login' : 'Belum punya akun? Daftar'}
        </Button>
      </Card>
    </Layout>
  )
}

export default Auth
