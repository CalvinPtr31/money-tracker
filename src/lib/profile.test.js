import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avatarPosition, displayName, dragPosition, validateAvatar, validateNewPassword, validatePasswordChange } from './profile.js'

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

test('dragPosition', () => {
  const tall = { width: 100, height: 300 }
  const centre = { x: 50, y: 50 }
  // 100px frame, 200px hidden vertically: dragging down 50px reveals more of the top.
  assert.deepEqual(dragPosition(centre, 30, 50, tall, 100), { x: 50, y: 25 })
  assert.deepEqual(dragPosition(centre, 0, -999, tall, 100), { x: 50, y: 100 })
  assert.deepEqual(dragPosition(centre, 50, 30, { width: 300, height: 100 }, 100), { x: 25, y: 50 })
  assert.deepEqual(dragPosition(centre, 20, 20, { width: 100, height: 100 }, 100), centre)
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
