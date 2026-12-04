import { useRef, useState } from 'react'
import Avatar from '../../components/Avatar.jsx'
import { dragPosition } from '../../lib/profile.js'
import ProfileForm from './ProfileForm.jsx'

const ARROWS = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }

// Moves the visible part of the photo; the uploaded file stays whole.
function AvatarPosition({ url, initial, onSave }) {
  const [position, setPosition] = useState(initial)
  const last = useRef(null)

  function move(frame, dx, dy) {
    const image = frame.querySelector('img')
    if (!image.naturalWidth) return
    const size = { width: image.naturalWidth, height: image.naturalHeight }
    setPosition((current) => dragPosition(current, dx, dy, size, image.clientWidth))
  }

  function start(event) {
    event.currentTarget.setPointerCapture(event.pointerId)
    last.current = { x: event.clientX, y: event.clientY }
  }

  function drag(event) {
    if (!last.current) return
    move(event.currentTarget, event.clientX - last.current.x, event.clientY - last.current.y)
    last.current = { x: event.clientX, y: event.clientY }
  }

  const stop = () => { last.current = null }

  function nudge(event) {
    const step = ARROWS[event.key]
    if (!step) return
    event.preventDefault()
    move(event.currentTarget, ...step)
  }

  return (
    <ProfileForm title="Posisi foto" submitLabel="Simpan posisi" action={() => onSave(position)}>
      <div
        className="position-drag"
        role="group"
        aria-label="Posisi foto, geser dengan tombol panah"
        tabIndex={0}
        onPointerDown={start}
        onPointerMove={drag}
        onPointerUp={stop}
        onPointerCancel={stop}
        onKeyDown={nudge}
      >
        <Avatar url={url} position={position} large />
      </div>
      <p className="muted">Geser foto untuk mengatur posisinya.</p>
    </ProfileForm>
  )
}

export default AvatarPosition
