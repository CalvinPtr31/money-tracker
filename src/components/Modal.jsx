// showModal() gives focus trapping and Escape-to-close for free.
const openModal = (dialog) => {
  if (dialog && !dialog.open) dialog.showModal()
}

function Modal({ label, onClose, children }) {
  return (
    <dialog ref={openModal} aria-label={label} onClose={onClose}>
      {children}
    </dialog>
  )
}

export default Modal
