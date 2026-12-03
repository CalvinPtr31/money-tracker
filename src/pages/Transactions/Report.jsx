import { MAIN_NAME } from '../../lib/pockets.js'
import { formatDate, formatRupiahFull, summarize, today } from '../../lib/transactions.js'

// Only visible on paper: the browser's print dialog turns it into the PDF.
function Report({ transactions, pocketNames, filterLabel }) {
  const { income, expense, balance } = summarize(transactions)

  return (
    <article className="report">
      <h1>Kantongku: laporan transaksi</h1>
      <p>Dibuat {formatDate(today())} · {filterLabel}</p>
      <p>
        Pemasukan {formatRupiahFull(income)} · Pengeluaran {formatRupiahFull(expense)} · Selisih {formatRupiahFull(balance)}
      </p>
      <table>
        <thead>
          <tr><th>Tanggal</th><th>Kategori</th><th>Kantong</th><th>Catatan</th><th>Nominal</th></tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t.id}>
              <td>{formatDate(t.date)}</td>
              <td>{t.category}</td>
              <td>{pocketNames.get(t.pocket_id) ?? MAIN_NAME}</td>
              <td>{t.note}</td>
              <td>{t.type === 'income' ? '+' : '−'}{formatRupiahFull(t.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  )
}

export default Report
