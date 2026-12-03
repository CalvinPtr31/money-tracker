import Button from '../../components/Button.jsx'
import Icon from '../../components/Icon.jsx'
import { formatDate, formatRupiah } from '../../lib/transactions.js'
import SetBalance from './SetBalance.jsx'

function Balance({ total, anchorDate, onSave, hidden, onToggleHidden }) {
  return (
    <section className="panel balance">
      <div className="page-head">
        <h2>Saldo total</h2>
        <SetBalance onSave={onSave} />
      </div>
      <p className={total < 0 ? 'figure expense' : 'figure'}>
        {formatRupiah(total)}
        <Button variant="eye" aria-label={hidden ? 'Tampilkan nominal' : 'Sembunyikan nominal'} onClick={onToggleHidden}>
          <Icon name={hidden ? 'eyeOff' : 'eye'} />
        </Button>
      </p>
      {anchorDate && <small>Diatur per {formatDate(anchorDate)}</small>}
    </section>
  )
}

export default Balance
