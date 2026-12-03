import { useState } from 'react'
import Avatar from '../../components/Avatar.jsx'
import Button from '../../components/Button.jsx'
import Field from '../../components/Field.jsx'
import LogoutButton from '../../components/LogoutButton.jsx'
import { AVATAR_TYPES, displayName, validateAvatar, validatePasswordChange } from '../../lib/profile.js'
import { supabase } from '../../lib/supabase.js'
import ProfileForm from './ProfileForm.jsx'
import ProfileSettings from './ProfileSettings.jsx'

const check = ({ data, error }) => {
  if (error) throw error
  return data
}

const fail = (message) => {
  if (message) throw new Error(message)
}

function Profile({ user }) {
  // Only matters on narrow screens; wider ones always show the forms.
  const [editing, setEditing] = useState(false)

  async function savePhoto(data) {
    const file = data.get('photo')
    fail(validateAvatar(file))
    const bucket = supabase.storage.from('avatars')
    // One fixed path per user, so a new photo replaces the old file.
    const path = `${user.id}/avatar`
    check(await bucket.upload(path, file, { upsert: true, contentType: file.type }))
    const avatarUrl = `${bucket.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`
    check(await supabase.auth.updateUser({ data: { avatar_url: avatarUrl } }))
    return 'Foto profil diperbarui.'
  }

  async function saveUsername(data) {
    const username = data.get('username').trim()
    fail(!username && 'Username wajib diisi.')
    check(await supabase.auth.updateUser({ data: { username } }))
    return 'Username diperbarui.'
  }

  async function saveEmail(data) {
    const email = data.get('email').trim()
    fail(email.toLowerCase() === user.email.toLowerCase() && 'Email baru sama dengan email sekarang.')
    check(await supabase.auth.updateUser({ email }))
    return 'Cek email lama dan email baru, lalu klik link konfirmasi.'
  }

  async function savePassword(data) {
    const values = Object.fromEntries(data)
    fail(validatePasswordChange(values))
    const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: values.current })
    if (error) throw error.code === 'invalid_credentials' ? new Error('Password lama salah.') : error
    check(await supabase.auth.updateUser({ password: values.next }))
    return 'Password diganti.'
  }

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
      <Button variant="mobile-only" aria-expanded={editing} aria-controls="account-forms" onClick={() => setEditing(!editing)}>
        Ubah profil
      </Button>
      <div id="account-forms" className={editing ? 'panels account-forms open' : 'panels account-forms'}>
        <ProfileForm title="Foto profil" submitLabel="Unggah foto" action={savePhoto}>
          <Field label="JPG, PNG, atau WebP, maksimal 2 MB">
            <input name="photo" type="file" accept={AVATAR_TYPES.join(',')} required />
          </Field>
        </ProfileForm>
        <ProfileForm title="Username" submitLabel="Simpan username" action={saveUsername}>
          <Field label="Username">
            <input key={name} name="username" defaultValue={name} maxLength={30} autoComplete="nickname" required />
          </Field>
        </ProfileForm>
        <ProfileForm title="Email" submitLabel="Ganti email" action={saveEmail}>
          {user.new_email && <p className="muted">Menunggu konfirmasi: {user.new_email}</p>}
          <Field label="Email baru">
            <input name="email" type="email" autoComplete="email" required />
          </Field>
        </ProfileForm>
        <ProfileForm title="Password" submitLabel="Ganti password" action={savePassword}>
          <Field label="Password lama">
            <input name="current" type="password" autoComplete="current-password" required />
          </Field>
          <Field label="Password baru">
            <input name="next" type="password" autoComplete="new-password" minLength={6} required />
          </Field>
          <Field label="Ulangi password baru">
            <input name="repeat" type="password" autoComplete="new-password" minLength={6} required />
          </Field>
        </ProfileForm>
      </div>
      <ProfileSettings />
    </>
  )
}

export default Profile
