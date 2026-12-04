import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avatarPosition, displayName, validateAvatar, validateNewPassword, validatePasswordChange } from './profile.js'

test('displayName', () => {
  assert.equal(displayName({ email: 'a@b.com', user_metadata: { username: ' Budi ' } }), 'Budi')
  assert.equal(displayName({ email: 'a@b.com', user_metadata: { username: '  ' } }), 'a')
  assert.equal(displayName({ email: 'a@b.com' }), 'a')
})

test('avatarPosition', () => {
  const at = (avatar_position) => avatarPosition({ user_metadata: { avatar_position } })
  assert.deepEqual(avatarPosition({}), { x: 50, y: 50 })
  assert.deepEqual(at(null), { x: 50, y: 50 })
  assert.deepEqual(at({ x: 0, y: 20 }), { x: 0, y: 20 })
  assert.deepEqual(at({ x: -5, y: 300 }), { x: 0, y: 100 })
  assert.deepEqual(at({ x: '10', y: NaN }), { x: 50, y: 50 })
})

test('validateAvatar', () => {
  assert.equal(validateAvatar({ type: 'image/png', size: 2 * 1024 * 1024 }), null)
  assert.ok(validateAvatar({ type: 'image/png', size: 2 * 1024 * 1024 + 1 }))
  assert.ok(validateAvatar({ type: 'image/svg+xml', size: 10 }))
  assert.ok(validateAvatar({ type: '', size: 0 }))
})

test('validateNewPassword', () => {
  assert.equal(validateNewPassword({ next: 'baru123', repeat: 'baru123' }), null)
  assert.ok(validateNewPassword({ next: '123', repeat: '123' }))
  assert.ok(validateNewPassword({ next: 'baru123', repeat: 'beda123' }))
})

test('validatePasswordChange', () => {
  const valid = { current: 'lama123', next: 'baru123', repeat: 'baru123' }
  assert.equal(validatePasswordChange(valid), null)
  for (const bad of [{ current: '' }, { next: '123', repeat: '123' }, { repeat: 'beda123' }, { next: 'lama123', repeat: 'lama123' }]) {
    assert.ok(validatePasswordChange({ ...valid, ...bad }), JSON.stringify(bad))
  }
})
