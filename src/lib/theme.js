// Per-device preference. Dark is the default.
const KEY = 'theme'

export function getTheme() {
  try {
    return globalThis.localStorage?.getItem(KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme
}

export function setTheme(theme) {
  applyTheme(theme)
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // The choice then lasts until the page is reloaded.
  }
}
