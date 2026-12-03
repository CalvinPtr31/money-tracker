import { Link } from 'react-router'
import Avatar from '../../components/Avatar.jsx'
import LogoutButton from '../../components/LogoutButton.jsx'
import { displayName } from '../../lib/profile.js'
import AccountForms from './AccountForms.jsx'
import ProfileSettings from './ProfileSettings.jsx'

function Profile({ user }) {
  const name = displayName(user)

  return (
    <>
      <h1>
        <span className="desktop-only">Profil</span>
        <span className="mobile-only">Pengaturan</span>
      </h1>
      <section className="panel identity">
        <Avatar url={user.user_metadata?.avatar_url} large />
        <div>
          <p className="user-name">{name}</p>
          <p className="muted">{user.email}</p>
        </div>
        <LogoutButton />
      </section>
      <Link to="/profil/ubah" className="edit-profile">Ubah profil</Link>
      <AccountForms user={user} className="inline-account" />
      <ProfileSettings />
    </>
  )
}

export default Profile
