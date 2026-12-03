import { useState } from 'react'
import { getTheme, setTheme } from '../../lib/theme.js'

function ThemeSwitch() {
  const [light, setLight] = useState(() => getTheme() === 'light')

  function toggle(event) {
    setTheme(event.target.checked ? 'light' : 'dark')
    setLight(event.target.checked)
  }

  return (
    <label className="menu-link switch">
      Tema terang
      <input type="checkbox" role="switch" checked={light} onChange={toggle} />
    </label>
  )
}

export default ThemeSwitch
