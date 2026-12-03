import { Link } from 'react-router'
import AccountForms from './AccountForms.jsx'

function EditProfile({ user }) {
  return (
    <>
      <Link to="/profil">← Kembali</Link>
      <h1>Ubah profil</h1>
      <AccountForms user={user} />
    </>
  )
}

export default EditProfile
