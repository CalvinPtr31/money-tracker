import { useState } from 'react'
import Button from './Button.jsx'
import Icon from './Icon.jsx'
import Modal from './Modal.jsx'
import TransactionForm from './TransactionForm.jsx'

function AddTransaction({ wallet, categories, onAdd }) {
  const [open, setOpen] = useState(false)

  async function add(transaction, cover) {
    const failure = await onAdd(transaction, cover)
    if (!failure) setOpen(false)
    return failure
  }

  return (
    <>
      <Button variant="primary fab" aria-label="Tambah transaksi" onClick={() => setOpen(true)}>
        <Icon name="plus" /> <span>Tambah transaksi</span>
      </Button>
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
