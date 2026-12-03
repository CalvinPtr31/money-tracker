import { useOutletContext } from 'react-router'
import DialogForm from '../../components/DialogForm.jsx'
import Field from '../../components/Field.jsx'
import { MAIN_NAME, validateTarget } from '../../lib/pockets.js'
import { formatDate, formatRupiah, today } from '../../lib/transactions.js'
import TargetCard from './TargetCard.jsx'

function Targets() {
  const { wallet, moves, pocketNames, completedTargets, createTarget, movePocket, completeTarget, archivePocket, setError } =
    useOutletContext()

  function create(data) {
    const target = {
      name: data.get('name').trim(),
      target: Number(data.get('target')),
      deadline: data.get('deadline') || null,
    }
    return validateTarget(target, today()) ?? createTarget(target)
  }

  async function run(message, request) {
    if (!window.confirm(message)) return
    const failure = await request()
    if (failure) setError(failure)
  }

  const complete = (t) =>
    run(`Selesaikan target "${t.name}"? Uangnya kembali ke ${MAIN_NAME}.`, () => completeTarget(t.id))
  const cancel = (t) =>
    run(`Batalkan target "${t.name}"? Tabungannya kembali ke ${MAIN_NAME}.`, () => archivePocket(t.id))

  return (
    <>
      <div className="page-head">
        <h1>Target</h1>
        <DialogForm trigger="Buat target" title="Buat target" submitLabel="Buat" action={create}>
          <Field label="Nama target">
            <input name="name" maxLength={30} placeholder="HP baru" required />
          </Field>
          <Field label="Harga (Rp)">
            <input name="target" type="number" inputMode="numeric" min="1" step="1" required />
          </Field>
          <Field label="Tenggat (opsional)">
            <input name="deadline" type="date" min={today()} />
          </Field>
        </DialogForm>
      </div>
      {wallet.targets.length === 0 ? (
        <p className="muted">Belum ada target. Buat satu untuk mulai menabung.</p>
      ) : (
        <ul className="targets">
          {wallet.targets.map((t) => (
            <TargetCard
              key={t.id}
              target={t}
              wallet={wallet}
              moves={moves}
              pocketNames={pocketNames}
              onMove={movePocket}
              onComplete={complete}
              onCancel={cancel}
            />
          ))}
        </ul>
      )}
      {completedTargets.length > 0 && (
        <section className="panel">
          <h2>Tercapai 🏆</h2>
          <ul className="history">
            {completedTargets.map((t) => (
              <li key={t.id}>
                <span>
                  {t.name}
                  <small className="muted">Selesai {formatDate(today(new Date(t.completed_at)))}</small>
                </span>
                <span>{formatRupiah(t.target)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

export default Targets
