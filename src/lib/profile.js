export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const AVATAR_MAX = 2 * 1024 * 1024

// Accounts created before usernames existed fall back to the email prefix.
export const displayName = (user) => user.user_metadata?.username?.trim() || user.email.split('@')[0]

export function validateAvatar(file) {
  if (!file?.size) return 'Pilih foto dulu.'
  if (!AVATAR_TYPES.includes(file.type)) return 'Format foto harus JPG, PNG, atau WebP.'
  if (file.size > AVATAR_MAX) return 'Ukuran foto maksimal 2 MB.'
  return null
}

export function validatePasswordChange({ current, next, repeat }) {
  if (!current) return 'Isi password lama.'
  if (next.length < 6) return 'Password baru minimal 6 karakter.'
  if (next !== repeat) return 'Ulangan password baru tidak sama.'
  if (next === current) return 'Password baru harus berbeda dari yang lama.'
  return null
}
