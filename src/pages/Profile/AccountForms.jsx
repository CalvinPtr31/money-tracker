import Field from '../../components/Field.jsx'
import { AVATAR_TYPES, avatarPosition, displayName, validateAvatar, validatePasswordChange } from '../../lib/profile.js'
import { supabase } from '../../lib/supabase.js'
import AvatarPosition from './AvatarPosition.jsx'
import ProfileForm from './ProfileForm.jsx'

const check = ({ data, error }) => {
  if (error) throw error
  return data
}

const fail = (message) => {
  if (message) throw new Error(message)
}

// Shown on the profile page on wide screens, and on its own page on narrow ones.
function AccountForms({ user, className = '' }) {
  async function savePhoto(data) {
    const file = data.get('photo')
    fail(validateAvatar(file))
    const bucket = supabase.storage.from('avatars')
    // One fixed path per user, so a new photo replaces the old file.
    const path = `${user.id}/avatar`
    check(await bucket.upload(path, file, { upsert: true, contentType: file.type }))
    const avatarUrl = `${bucket.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`
    check(await supabase.auth.updateUser({ data: { avatar_url: avatarUrl, avatar_position: null } }))
    return 'Foto profil diperbarui.'
  }

  async function savePosition(position) {
    check(await supabase.auth.updateUser({ data: { avatar_position: position } }))
    return 'Posisi foto disimpan.'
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
    <div className={`panels ${className}`}>
      <ProfileForm title="Foto profil" submitLabel="Unggah foto" action={savePhoto}>
        <Field label="JPG, PNG, atau WebP, maksimal 2 MB">
          <input name="photo" type="file" accept={AVATAR_TYPES.join(',')} required />
        </Field>
      </ProfileForm>
      {user.user_metadata?.avatar_url && (
        <AvatarPosition
          key={user.user_metadata.avatar_url}
          url={user.user_metadata.avatar_url}
          initial={avatarPosition(user)}
          onSave={savePosition}
        />
      )}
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
  )
}

export default AccountForms
