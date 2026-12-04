import { Link } from 'react-router'
import Avatar from '../../components/Avatar.jsx'
import LogoutButton from '../../components/LogoutButton.jsx'
import { avatarPosition, displayName } from '../../lib/profile.js'
import AccountForms from './AccountForms.jsx'
import LockSettings from './LockSettings.jsx'
import ThemeSwitch from './ThemeSwitch.jsx'

function Profile({ user }) {
  const name = displayName(user)

  return (
    <>
      <h1>
        <span className="desktop-only">Profil</span>
        <span className="mobile-only">Pengaturan</span>
      </h1>
      <section className="panel identity">
        <Avatar url={user.user_metadata?.avatar_url} position={avatarPosition(user)} large />
        <div>
          <p className="user-name">{name}</p>
          <p className="muted">{user.email}</p>
        </div>
        <LogoutButton />
      </section>
      <Link to="/profil/ubah" className="edit-profile">Ubah profil</Link>
      <AccountForms user={user} className="inline-account" />
      <ThemeSwitch />
      <LockSettings user={user} />
      <Link to="/profil/kategori" className="menu-link">Kategori</Link>
      <Link to="/profil/bantuan" className="menu-link">Bantuan</Link>
      <Link to="/profil/hapus" className="menu-link expense">Hapus data atau akun</Link>
      <section className="panel about">
        <img className="brand-mark" src="/favicon.svg" alt="" />
        <div>
          <h2>Kantongku</h2>
          <p className="muted">Versi {__APP_VERSION__}</p>
        </div>
      </section>
    </>
  )
}

export default Profile
