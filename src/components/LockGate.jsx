import { useEffect, useState } from 'react'
import { needsUnlock, watchSession } from '../lib/lock.js'
import LockScreen from './LockScreen.jsx'

// Renders the app only while unlocked. A reload or a short absence does not lock it.
function LockGate({ user, children }) {
  const [locked, setLocked] = useState(() => needsUnlock(user.id))

  useEffect(() => {
    if (!locked) return watchSession(user.id, document, window, () => setLocked(true))
  }, [user.id, locked])

  return locked ? <LockScreen user={user} onUnlock={() => setLocked(false)} /> : children
}

export default LockGate
