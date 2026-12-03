import { useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import DialogForm from '../../components/DialogForm.jsx'
import Field from '../../components/Field.jsx'
import FormModal from '../../components/FormModal.jsx'
import Icon from '../../components/Icon.jsx'
import Menu from '../../components/Menu.jsx'
import { CATEGORIES, validateCategory } from '../../lib/transactions.js'

const NameField = ({ value }) => (
  <Field label="Nama kategori">
    <input name="name" maxLength={30} defaultValue={value} required />
  </Field>
)

function Categories() {
  const { categories, customCategories, createCategory, renameCategory, deleteCategory, setError } = useOutletContext()
  const [renaming, setRenaming] = useState(null)

  function create(data) {
    const name = data.get('name').trim()
    return validateCategory(name, categories) ?? createCategory(name)
  }

  function rename(data) {
    const name = data.get('name').trim()
    if (name === renaming.name) return
    const others = categories.filter((c) => c !== renaming.name)
    return validateCategory(name, others) ?? renameCategory(renaming.id, name)
  }

  async function remove(category) {
    if (!window.confirm(`Hapus kategori "${category.name}"? Transaksinya pindah ke Lainnya.`)) return
    const failure = await deleteCategory(category.id)
    if (failure) setError(failure)
  }

  return (
    <>
      <Link to="/profil" className="back">
        <Icon name="left" /> Kembali
      </Link>
      <div className="page-head">
        <h1>Kategori</h1>
        <DialogForm trigger="Tambah kategori" title="Tambah kategori" submitLabel="Tambah" action={create}>
          <NameField />
        </DialogForm>
      </div>
      <section className="panel">
        <h2>Kategori kamu</h2>
        {customCategories.length === 0 ? (
          <p className="muted">Belum ada kategori buatan sendiri.</p>
        ) : (
          <ul className="history">
            {customCategories.map((c) => (
              <li key={c.id}>
                <span>{c.name}</span>
                <Menu
                  label={`Aksi untuk ${c.name}`}
                  items={[
                    { text: 'Ubah nama', onSelect: () => setRenaming(c) },
                    { text: 'Hapus', danger: true, onSelect: () => remove(c) },
                  ]}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="panel">
        <h2>Kategori bawaan</h2>
        <p className="muted">{CATEGORIES.join(', ')}</p>
      </section>
      {renaming && (
        <FormModal title="Ubah nama kategori" submitLabel="Simpan" action={rename} onClose={() => setRenaming(null)}>
          <NameField value={renaming.name} />
        </FormModal>
      )}
    </>
  )
}

export default Categories
