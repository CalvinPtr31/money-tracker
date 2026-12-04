import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import Button from './Button.jsx'
import Icon from './Icon.jsx'
import Modal from './Modal.jsx'
import MoveMoney from './MoveMoney.jsx'
import TransactionForm from './TransactionForm.jsx'

// With `withAssistant`, the narrow-screen + button first offers the form or the assistant.
function AddTransaction({ wallet, categories, onAdd, onMove, withAssistant }) {
  const [moving, setMoving] = useState(false)
  const [open, setOpen] = useState(false)
  const [dial, setDial] = useState(false)
  const toggle = useRef(null)

  useEffect(() => {
    if (!dial) return
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setDial(false)
      toggle.current.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [dial])

  async function add(transaction, cover) {
    const failure = await onAdd(transaction, cover)
    if (!failure) setOpen(false)
    return failure
  }

  function openForm() {
    setDial(false)
    setOpen(true)
  }

  return (
    <>
      <Button variant={withAssistant ? 'primary fab desktop-only' : 'primary fab'} aria-label="Tambah transaksi" onClick={openForm}>
        <Icon name="plus" /> <span>Tambah transaksi</span>
      </Button>
      {withAssistant && (
        <>
          {dial && <div className="dial-backdrop mobile-only" onClick={() => setDial(false)} />}
          <button
            ref={toggle}
            type="button"
            className={dial ? 'primary fab mobile-only open' : 'primary fab mobile-only'}
            aria-label={dial ? 'Tutup pilihan' : 'Buka pilihan tambah'}
            aria-expanded={dial}
            onClick={() => setDial(!dial)}
          >
            <Icon name="plus" />
          </button>
          {dial && (
            <div className="dial mobile-only">
              <Link to="/asisten"><Icon name="chat" /> Tanya Asisten</Link>
              {wallet.pockets.length > 0 && (
                <Button onClick={() => { setDial(false); setMoving(true) }}><Icon name="transactions" /> Pindah uang</Button>
              )}
              <Button onClick={openForm}><Icon name="plus" /> Tambah transaksi</Button>
            </div>
          )}
        </>
      )}
      {moving && <MoveMoney wallet={wallet} onMove={onMove} onClose={() => setMoving(false)} />}
      {open && (
        <Modal label="Tambah transaksi" onClose={() => setOpen(false)}>
          <TransactionForm wallet={wallet} categories={categories} onSubmit={add} />
          <Button variant="link" onClick={() => setOpen(false)}>Batal</Button>
        </Modal>
      )}
    </>
  )
}

export default AddTransaction
