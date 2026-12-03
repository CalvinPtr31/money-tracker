import assert from 'node:assert/strict'
import { test } from 'node:test'
import { displayName, validateAvatar, validatePasswordChange } from './profile.js'

test('displayName', () => {
  assert.equal(displayName({ email: 'a@b.com', user_metadata: { username: ' Budi ' } }), 'Budi')
  assert.equal(displayName({ email: 'a@b.com', user_metadata: { username: '  ' } }), 'a')
  assert.equal(displayName({ email: 'a@b.com' }), 'a')
})

test('validateAvatar', () => {
  assert.equal(validateAvatar({ type: 'image/png', size: 2 * 1024 * 1024 }), null)
  assert.ok(validateAvatar({ type: 'image/png', size: 2 * 1024 * 1024 + 1 }))
  assert.ok(validateAvatar({ type: 'image/svg+xml', size: 10 }))
  assert.ok(validateAvatar({ type: '', size: 0 }))
})

test('validatePasswordChange', () => {
  const valid = { current: 'lama123', next: 'baru123', repeat: 'baru123' }
  assert.equal(validatePasswordChange(valid), null)
  for (const bad of [{ current: '' }, { next: '123', repeat: '123' }, { repeat: 'beda123' }, { next: 'lama123', repeat: 'lama123' }]) {
    assert.ok(validatePasswordChange({ ...valid, ...bad }), JSON.stringify(bad))
  }
})
