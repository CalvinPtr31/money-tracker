import { MAIN_NAME } from '../lib/pockets.js'
import { formatDate, formatRupiah } from '../lib/transactions.js'
import Button from './Button.jsx'
import Icon from './Icon.jsx'

function TransactionList({ transactions, pocketNames, onDelete, emptyText = 'Belum ada transaksi.' }) {
  if (transactions.length === 0) return <p className="muted">{emptyText}</p>

  return (
    <ul className="list">
      {transactions.map((t) => (
        <li key={t.id}>
          <span className={`badge ${t.type}`} title={t.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}>
            <Icon name={t.type === 'income' ? 'down' : 'up'} />
          </span>
          <div>
            <strong>{t.category}</strong>
            <small>
              {formatDate(t.date)}
              {pocketNames.size > 0 && ` · ${pocketNames.get(t.pocket_id) ?? MAIN_NAME}`}
              {t.note && ` · ${t.note}`}
            </small>
          </div>
          <span className={`amount ${t.type}`}>{t.type === 'income' ? '+' : '−'}{formatRupiah(t.amount)}</span>
          {onDelete && (
            <Button
              variant="link"
              onClick={() => window.confirm('Hapus transaksi ini?') && onDelete(t.id)}
            >
              Hapus
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}

export default TransactionList
