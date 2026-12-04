import { useState } from 'react'
import Avatar from '../../components/Avatar.jsx'
import Field from '../../components/Field.jsx'
import ProfileForm from './ProfileForm.jsx'

// Moves the visible part of the photo; the uploaded file stays whole.
function AvatarPosition({ url, initial, onSave }) {
  const [position, setPosition] = useState(initial)
  const slider = (axis, label) => (
    <Field label={label}>
      <input
        type="range"
        min="0"
        max="100"
        value={position[axis]}
        onChange={(event) => setPosition({ ...position, [axis]: Number(event.target.value) })}
      />
    </Field>
  )

  return (
    <ProfileForm title="Posisi foto" submitLabel="Simpan posisi" action={() => onSave(position)}>
      <div className="position-preview">
        <Avatar url={url} position={position} large />
      </div>
      {slider('y', 'Geser atas-bawah')}
      {slider('x', 'Geser kiri-kanan')}
    </ProfileForm>
  )
}

export default AvatarPosition
