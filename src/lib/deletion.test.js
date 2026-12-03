import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deleteEverything } from './deletion.js'

function fake({ signInError = null } = {}) {
  const calls = []
  const done = (name, result = { error: null }) => async (...args) => (calls.push([name, ...args]), result)
  const client = {
    auth: { signInWithPassword: done('signIn', { error: signInError }), signOut: done('signOut') },
    storage: { from: () => ({ remove: done('removePhoto') }) },
    rpc: done('rpc'),
  }
  return { client, calls, names: () => calls.map((c) => c[0]) }
}

const user = { id: 'u', email: 'a@b.c' }
const good = { password: 'secret', confirm: 'HAPUS' }

test('nothing is called without the typed word or the final yes', async () => {
  const f = fake()
  assert.ok(await deleteEverything(f.client, user, 'account', { ...good, confirm: 'hapus' }, () => true))
  assert.equal(await deleteEverything(f.client, user, 'account', good, () => false), '')
  assert.deepEqual(f.calls, [])
})

test('a wrong password deletes nothing', async () => {
  const f = fake({ signInError: { code: 'invalid_credentials' } })
  assert.equal(await deleteEverything(f.client, user, 'account', good, () => true), 'Password salah.')
  assert.deepEqual(f.names(), ['signIn'])
})

test('data keeps the photo and session; account removes both', async () => {
  const data = fake()
  assert.equal(await deleteEverything(data.client, user, 'data', good, () => true), undefined)
  assert.deepEqual(data.names(), ['signIn', 'rpc'])
  assert.equal(data.calls[1][1], 'delete_my_data')
  const account = fake()
  await deleteEverything(account.client, user, 'account', good, () => true)
  assert.deepEqual(account.names(), ['signIn', 'removePhoto', 'rpc', 'signOut'])
  assert.equal(account.calls[2][1], 'delete_my_account')
})
