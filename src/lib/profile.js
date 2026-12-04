export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const AVATAR_MAX = 2 * 1024 * 1024

// Accounts created before usernames existed fall back to the email prefix.
export const displayName = (user) => user.user_metadata?.username?.trim() || user.email.split('@')[0]

// Which part of the photo the avatar frame shows, in percent. Centre by default.
export function avatarPosition(user) {
  const { x, y } = user.user_metadata?.avatar_position ?? {}
  const percent = (value) => (Number.isFinite(value) ? clampPercent(value) : 50)
  return { x: percent(x), y: percent(y) }
}

const clampPercent = (value) => Math.min(100, Math.max(0, value))

// New position after the photo is dragged by (dx, dy) pixels inside a square frame of side `frame`.
// The photo covers the frame, so it can only move along the side that overflows.
export function dragPosition(position, dx, dy, { width, height }, frame) {
  const scale = frame / Math.min(width, height)
  const move = (percent, delta, side) => {
    const overflow = side * scale - frame
    return overflow > 0.5 ? clampPercent(percent - (delta / overflow) * 100) : percent
  }
  return { x: move(position.x, dx, width), y: move(position.y, dy, height) }
}

export function validateAvatar(file) {
  if (!file?.size) return 'Pilih foto dulu.'
  if (!AVATAR_TYPES.includes(file.type)) return 'Format foto harus JPG, PNG, atau WebP.'
  if (file.size > AVATAR_MAX) return 'Ukuran foto maksimal 2 MB.'
  return null
}

export function validateNewPassword({ next, repeat }) {
  if (next.length < 6) return 'Password baru minimal 6 karakter.'
  if (next !== repeat) return 'Ulangan password baru tidak sama.'
  return null
}

export function validatePasswordChange({ current, next, repeat }) {
  if (!current) return 'Isi password lama.'
  const invalid = validateNewPassword({ next, repeat })
  if (invalid) return invalid
  if (next === current) return 'Password baru harus berbeda dari yang lama.'
  return null
}
