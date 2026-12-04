// Per-device screen lock. It hides the app from someone holding the unlocked phone;
// it does not protect the stored Supabase session from someone who can read browser data.
export const MAX_FAILS = 5
export const LOCK_AFTER_MS = 2 * 60_000
export const PIN_LENGTH = 6

// Keypad input: returns what stays typed, and the finished PIN after the last digit.
export function pressDigit(typed, digit) {
  const next = typed + digit
  return next.length < PIN_LENGTH ? { typed: next } : { typed: '', done: next }
}

// "Enter, then repeat". first is the PIN waiting to be repeated, '' on the first entry.
export function newPinStep(first, pin) {
  if (!first) return { first: pin }
  const error = validatePin({ pin: first, repeat: pin })
  return error ? { first: '', error } : { first: '', done: pin }
}

const key = (userId) => `lock:${userId}`

export function getLock(userId) {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(key(userId)) ?? 'null')
  } catch {
    return null
  }
}

const save = (userId, lock) => localStorage.setItem(key(userId), JSON.stringify(lock))

export const removeLock = (userId) => localStorage.removeItem(key(userId))

// Locked unless the app was in use, unlocked, within the last LOCK_AFTER_MS.
export function needsUnlock(userId, now = Date.now()) {
  const lock = getLock(userId)
  if (!lock) return false
  const away = now - lock.seen
  return !(away >= 0 && away <= LOCK_AFTER_MS)
}

function markSeen(userId) {
  const lock = getLock(userId)
  if (lock) save(userId, { ...lock, seen: Date.now() })
}

// Run only while unlocked. Records when the app is left or reloaded; returns the cleanup.
export function watchSession(userId, doc, win, onLock) {
  const onVisibility = () => {
    if (doc.hidden) markSeen(userId)
    else if (needsUnlock(userId)) onLock()
  }
  // Closing an already hidden app must not restart the clock.
  const onPageHide = () => {
    if (!doc.hidden) markSeen(userId)
  }
  doc.addEventListener('visibilitychange', onVisibility)
  win.addEventListener('pagehide', onPageHide)
  return () => {
    doc.removeEventListener('visibilitychange', onVisibility)
    win.removeEventListener('pagehide', onPageHide)
  }
}

const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
const random = (length) => crypto.getRandomValues(new Uint8Array(length))

async function hashPin(pin, salt) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const params = { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: 100_000 }
  return toBase64(await crypto.subtle.deriveBits(params, material, 256))
}

export function validatePin({ pin, repeat }) {
  if (!/^\d{6}$/.test(pin)) return 'PIN harus 6 angka.'
  if (pin !== repeat) return 'Ulangan PIN tidak sama.'
  return null
}

// Sets or replaces the PIN. An enrolled biometric stays enrolled.
export async function setPin(userId, pin) {
  const salt = toBase64(random(16))
  const hash = await hashPin(pin, salt)
  save(userId, { credentialId: getLock(userId)?.credentialId, salt, hash, fails: 0 })
}

// 'ok', 'wrong', or 'blocked' after too many wrong tries.
export async function checkPin(userId, pin) {
  const lock = getLock(userId)
  if (!lock || lock.fails >= MAX_FAILS) return 'blocked'
  // Counted before hashing, so reloading mid-check cannot skip it.
  save(userId, { ...lock, fails: lock.fails + 1 })
  if ((await hashPin(pin, lock.salt)) !== lock.hash) return lock.fails + 1 >= MAX_FAILS ? 'blocked' : 'wrong'
  save(userId, { ...lock, fails: 0 })
  return 'ok'
}

export async function biometricAvailable() {
  try {
    return Boolean(await globalThis.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable())
  } catch {
    return false
  }
}

// WebAuthn used only as a local "is this the device owner" prompt; no server verifies it.
export async function enableBiometric(userId, name) {
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: random(32),
      rp: { name: 'Kantongku' },
      user: { id: new TextEncoder().encode(userId), name, displayName: name },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
    },
  })
  save(userId, { ...getLock(userId), credentialId: toBase64(credential.rawId) })
}

export function disableBiometric(userId) {
  save(userId, { ...getLock(userId), credentialId: undefined })
}

// Resolves true when the device verified the user; throws if cancelled or failed.
export async function checkBiometric(userId) {
  const lock = getLock(userId)
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge: random(32),
      allowCredentials: [{ type: 'public-key', id: fromBase64(lock.credentialId) }],
      userVerification: 'required',
    },
  })
  if (!assertion) return false
  save(userId, { ...lock, fails: 0 })
  return true
}
