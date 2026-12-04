import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LOCK_AFTER_MS, MAX_FAILS, checkPin, getLock, needsUnlock, newPinStep, pressDigit, removeLock, setPin, validatePin, watchSession } from './lock.js'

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

test('pressDigit finishes on the sixth digit', () => {
  assert.deepEqual(pressDigit('', '7'), { typed: '7' })
  assert.deepEqual(pressDigit('1234', '5'), { typed: '12345' })
  assert.deepEqual(pressDigit('12345', '6'), { typed: '', done: '123456' })
})

test('newPinStep asks twice', () => {
  assert.deepEqual(newPinStep('', '123456'), { first: '123456' })
  assert.deepEqual(newPinStep('123456', '123456'), { first: '', done: '123456' })
  const mismatch = newPinStep('123456', '654321')
  assert.ok(mismatch.error)
  assert.equal(mismatch.done, undefined)
})

// Stands in for document and window.
const page = () => Object.assign(new EventTarget(), { hidden: false })
const setSeen = (seen) => store.set('lock:s', JSON.stringify({ ...getLock('s'), seen }))

test('needsUnlock', async () => {
  assert.equal(needsUnlock('nobody'), false)
  await setPin('s', '123456')
  assert.equal(needsUnlock('s'), true)
  for (const [seen, locked] of [[1000, false], [1000 + LOCK_AFTER_MS, true], [999 - LOCK_AFTER_MS, true], ['x', true]]) {
    setSeen(seen)
    assert.equal(needsUnlock('s', 1000), locked, String(seen))
  }
})

test('watchSession: reload stays open, a long absence locks, closing cannot extend it', async () => {
  await setPin('s', '123456')
  const doc = page()
  const win = new EventTarget()
  let locks = 0
  const stop = watchSession('s', doc, win, () => locks++)
  const fire = (hidden, target, type) => {
    doc.hidden = hidden
    target.dispatchEvent(new Event(type))
  }

  fire(false, win, 'pagehide')
  assert.equal(needsUnlock('s'), false)

  fire(true, doc, 'visibilitychange')
  fire(false, doc, 'visibilitychange')
  assert.equal(locks, 0)

  fire(true, doc, 'visibilitychange')
  setSeen(Date.now() - LOCK_AFTER_MS - 1)
  fire(true, win, 'pagehide')
  assert.equal(needsUnlock('s'), true)
  fire(false, doc, 'visibilitychange')
  assert.equal(locks, 1)

  stop()
  fire(false, win, 'pagehide')
  assert.equal(needsUnlock('s'), true)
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
