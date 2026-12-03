import { supabase } from '../lib/supabase.js'
import Button from './Button.jsx'
import Icon from './Icon.jsx'

async function logout() {
  const { error } = await supabase.auth.signOut()
  if (error) window.alert(`Logout gagal: ${error.message}`)
}

function LogoutButton({ className }) {
  return (
    <Button variant={className} onClick={logout}>
      <Icon name="logout" /> <span>Logout</span>
    </Button>
  )
}

export default LogoutButton
