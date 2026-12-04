import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MAX_FAILS, checkPin, getLock, removeLock, setPin, validatePin } from './lock.js'

const store = new Map()
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
  removeItem: (k) => store.delete(k),
}

test('validatePin', () => {
  assert.equal(validatePin({ pin: '012345', repeat: '012345' }), null)
  for (const pin of ['12345', '1234567', '12a456', '']) assert.ok(validatePin({ pin, repeat: pin }), pin)
  assert.ok(validatePin({ pin: '123456', repeat: '654321' }))
})

test('checkPin counts wrong tries and blocks', async () => {
  await setPin('u', '123456')
  assert.ok(!JSON.stringify(getLock('u')).includes('123456'))
  assert.equal(await checkPin('u', '000000'), 'wrong')
  assert.equal(await checkPin('u', '123456'), 'ok')
  assert.equal(getLock('u').fails, 0)
  for (let i = 1; i < MAX_FAILS; i++) assert.equal(await checkPin('u', '000000'), 'wrong')
  assert.equal(await checkPin('u', '000000'), 'blocked')
  assert.equal(await checkPin('u', '123456'), 'blocked')
  await setPin('u', '222222')
  assert.equal(await checkPin('u', '222222'), 'ok')
  removeLock('u')
  assert.equal(getLock('u'), null)
})
