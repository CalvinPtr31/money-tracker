// "Hide balances" is a per-device display preference, not a security measure.
const KEY = 'hide-amounts'

function read() {
  // Storage can be missing (tests) or throw (blocked by the browser).
  try {
    return globalThis.localStorage?.getItem(KEY) === '1'
  } catch {
    return false
  }
}

let hidden = read()

export const isHidden = () => hidden

export function setHidden(value) {
  hidden = value
  try {
    globalThis.localStorage?.setItem(KEY, value ? '1' : '0')
  } catch {
    // The choice then lasts until the page is reloaded.
  }
}
