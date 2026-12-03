import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import AccountForms from './AccountForms.jsx'

function EditProfile({ user }) {
  return (
    <>
      <Link to="/profil" className="back">
        <Icon name="left" /> Kembali
      </Link>
      <h1>Ubah profil</h1>
      <AccountForms user={user} />
    </>
  )
}

export default EditProfile
