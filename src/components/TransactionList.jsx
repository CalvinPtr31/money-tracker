import { MAIN_NAME } from '../lib/pockets.js'
import { formatDate, formatRupiah } from '../lib/transactions.js'
import Icon from './Icon.jsx'
import Menu from './Menu.jsx'

function TransactionList({ transactions, pocketNames, onEdit, onDelete, emptyText = 'Belum ada transaksi.' }) {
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
          {(onEdit || onDelete) && (
            <Menu
              label={`Aksi untuk ${t.category} ${formatRupiah(t.amount)}`}
              items={[
                onEdit && { text: 'Ubah', onSelect: () => onEdit(t) },
                onDelete && { text: 'Hapus', danger: true, onSelect: () => window.confirm('Hapus transaksi ini?') && onDelete(t.id) },
              ].filter(Boolean)}
            />
          )}
        </li>
      ))}
    </ul>
  )
}

export default TransactionList
