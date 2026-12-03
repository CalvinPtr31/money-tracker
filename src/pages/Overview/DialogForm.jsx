import { useState } from 'react'
import Button from '../../components/Button.jsx'
import FormModal from './FormModal.jsx'

// A button that opens a FormModal.
function DialogForm({ trigger, ...form }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>{trigger}</Button>
      {open && <FormModal {...form} onClose={() => setOpen(false)} />}
    </>
  )
}

export default DialogForm
