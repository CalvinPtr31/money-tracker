import { useState } from 'react'
import Button from '../../components/Button.jsx'
import Field from '../../components/Field.jsx'
import FormModal from '../../components/FormModal.jsx'
import Menu from '../../components/Menu.jsx'
import Modal from '../../components/Modal.jsx'
import PocketOptions from '../../components/PocketOptions.jsx'
import { MAIN_NAME, targetProgress, validateAmount } from '../../lib/pockets.js'
import { formatDate, formatRupiah, today } from '../../lib/transactions.js'

const AmountField = () => (
  <Field label="Jumlah (Rp)">
    <input name="amount" type="number" inputMode="numeric" min="1" step="1" required />
  </Field>
)

function History({ target, moves, pocketNames }) {
  const rows = moves.filter((m) => m.to_pocket === target.id || m.from_pocket === target.id)
  if (rows.length === 0) return <p className="muted">Belum ada setoran.</p>

  return (
    <ul className="history">
      {rows.map((m) => {
        const saved = m.to_pocket === target.id
        const other = pocketNames.get(saved ? m.from_pocket : m.to_pocket) ?? MAIN_NAME
        return (
          <li key={m.id}>
            <span>
              {formatDate(today(new Date(m.created_at)))}
              <small className="muted">{saved ? `Dari ${other}` : `Ditarik ke ${other}`}</small>
            </span>
            <span className={saved ? 'income' : 'expense'}>{saved ? '+' : '−'}{formatRupiah(m.amount)}</span>
          </li>
        )
      })}
    </ul>
  )
}

function TargetCard({ target, wallet, moves, pocketNames, onMove, onComplete, onCancel }) {
  const [form, setForm] = useState(null)
  const [celebrate, setCelebrate] = useState(false)
  const close = () => setForm(null)
  const { percent, remaining, reached, perMonth, overdue } = targetProgress(target, target.balance, today())

  async function deposit(data) {
    const from = data.get('from')
    const amount = Number(data.get('amount'))
    const available = wallet.pockets.find((p) => p.id === from)?.balance ?? wallet.main
    const failure = validateAmount(amount, available) ?? (await onMove(from || null, target.id, amount))
    if (!failure && !reached && target.balance + amount >= target.target) setCelebrate(true)
    return failure
  }

  function withdraw(data) {
    const amount = Number(data.get('amount'))
    return validateAmount(amount, target.balance) ?? onMove(target.id, null, amount)
  }

  return (
    <li className="panel target">
      <div className="pocket-head">
        <h2>{target.name}</h2>
        <Menu
          label={`Aksi untuk ${target.name}`}
          items={[
            { text: 'Riwayat', onSelect: () => setForm('history') },
            { text: 'Batalkan target', danger: true, onSelect: () => onCancel(target) },
          ]}
        />
      </div>
      <p className="figure">{formatRupiah(target.balance)}</p>
      <p className="muted">dari {formatRupiah(target.target)}</p>
      <progress max="100" value={percent} aria-label={`Progres ${target.name}`} />
      <p>
        <strong>{percent}%</strong> · {reached ? <span className="income">Tercapai 🎉</span> : `Kurang ${formatRupiah(remaining)}`}
      </p>
      {target.deadline && !reached && (
        <p className={overdue ? 'expense' : 'muted'}>
          {overdue
            ? `Lewat tenggat ${formatDate(target.deadline)}`
            : `Tenggat ${formatDate(target.deadline)}: nabung ${formatRupiah(perMonth)} per bulan`}
        </p>
      )}
      <div className="actions">
        {reached
          ? <Button variant="primary" onClick={() => onComplete(target)}>Selesaikan</Button>
          : <Button variant="primary" onClick={() => setForm('deposit')}>Nabung</Button>}
        <Button disabled={target.balance <= 0} onClick={() => setForm('withdraw')}>Tarik</Button>
      </div>
      {form === 'deposit' && (
        <FormModal title={`Nabung untuk ${target.name}`} submitLabel="Nabung" action={deposit} onClose={close}>
          <Field label="Dari">
            <select name="from"><PocketOptions wallet={wallet} /></select>
          </Field>
          <AmountField />
        </FormModal>
      )}
      {form === 'withdraw' && (
        <FormModal title={`Tarik dari ${target.name}`} submitLabel="Tarik" action={withdraw} onClose={close}>
          <p className="muted">Tersedia {formatRupiah(target.balance)}, kembali ke {MAIN_NAME}.</p>
          <AmountField />
        </FormModal>
      )}
      {form === 'history' && (
        <Modal label={`Riwayat ${target.name}`} onClose={close}>
          <div className="card">
            <h2>Riwayat {target.name}</h2>
            <History target={target} moves={moves} pocketNames={pocketNames} />
          </div>
          <Button variant="link" onClick={close}>Tutup</Button>
        </Modal>
      )}
      {celebrate && (
        <Modal label="Target tercapai" onClose={() => setCelebrate(false)}>
          <div className="card celebrate">
            <p className="party" aria-hidden="true">🎉🏆🎉</p>
            <h2>Selamat, target tercapai!</h2>
            <p>Kamu berhasil mengumpulkan {formatRupiah(target.target)} untuk {target.name}. Konsistensimu keren.</p>
            <p className="muted">
              Selesaikan target untuk mengembalikan uangnya ke {MAIN_NAME}, lalu catat pembeliannya sebagai pengeluaran.
            </p>
            <Button
              variant="primary"
              onClick={() => {
                setCelebrate(false)
                onComplete(target)
              }}
            >
              Selesaikan
            </Button>
          </div>
          <Button variant="link" onClick={() => setCelebrate(false)}>Nanti saja</Button>
        </Modal>
      )}
    </li>
  )
}

export default TargetCard
