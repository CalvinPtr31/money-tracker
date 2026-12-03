import { formatDate, formatRupiah } from '../../lib/transactions.js'
import SetBalance from './SetBalance.jsx'

function Balance({ total, anchorDate, onSave }) {
  return (
    <section className="panel balance">
      <div className="page-head">
        <h2>Saldo total</h2>
        <SetBalance onSave={onSave} />
      </div>
      <p className={total < 0 ? 'figure expense' : 'figure'}>{formatRupiah(total)}</p>
      {anchorDate && <small>Diatur per {formatDate(anchorDate)}</small>}
    </section>
  )
}

export default Balance
