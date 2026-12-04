import { useEffect, useState } from 'react'
import { LOCK_AFTER_MS, getLock } from '../lib/lock.js'
import LockScreen from './LockScreen.jsx'

// Renders the app only while unlocked.
function LockGate({ user, children }) {
  const [locked, setLocked] = useState(() => Boolean(getLock(user.id)))

  useEffect(() => {
    let hiddenAt = null
    const onVisibility = () => {
      if (document.hidden) hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt > LOCK_AFTER_MS && getLock(user.id)) setLocked(true)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [user.id])

  return locked ? <LockScreen user={user} onUnlock={() => setLocked(false)} /> : children
}

export default LockGate
