import { Link, NavLink, Outlet } from 'react-router'
import { avatarPosition, displayName } from '../lib/profile.js'
import Avatar from './Avatar.jsx'
import Brand from './Brand.jsx'
import Icon from './Icon.jsx'
import LogoutButton from './LogoutButton.jsx'

const MENU = [
  { to: '/', icon: 'dashboard', label: 'Home' },
  { to: '/transaksi', icon: 'transactions', label: 'Transaction' },
  { to: '/target', icon: 'target', label: 'Target' },
]

function AppLayout({ user }) {
  const name = displayName(user)

  return (
    <div className="app">
      <aside>
        <Brand />
        <nav aria-label="Menu utama">
          <small>MENU UTAMA</small>
          {MENU.map(({ to, icon, label }) => (
            <NavLink key={to} to={to} end>
              <Icon name={icon} /> {label}
            </NavLink>
          ))}
          {/* On narrow screens the assistant is opened from Home. */}
          <NavLink to="/asisten" className="desktop-only">
            <Icon name="chat" /> Asisten
          </NavLink>
          {/* On desktop the profile is reached from the top bar. */}
          <NavLink to="/profil" className="mobile-only">
            <Icon name="settings" /> Pengaturan
          </NavLink>
        </nav>
        <LogoutButton className="side-logout" />
      </aside>
      <div className="content">
        <header className="topbar">
          <p className="greeting">
            <span className="desktop-only">Selamat datang, </span>
            <span className="mobile-only">Halo, </span>
            {name} 👋
          </p>
          <Link to="/profil" className="user" aria-label={`Profil ${name}`}>
            <Avatar url={user.user_metadata?.avatar_url} position={avatarPosition(user)} />
            <span>
              <span className="user-name">{name}</span>
              <small>{user.email}</small>
            </span>
          </Link>
        </header>
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AppLayout
