import { Link } from 'react-router'
import { allowanceStatus } from '../../lib/assistant.js'
import { formatDate, formatRupiah } from '../../lib/transactions.js'

function AllowanceCard({ data }) {
  const status = allowanceStatus(data)

  return (
    <section className="panel">
      <div className="page-head">
        <h2>Jatah hari ini</h2>
        <Link to="/asisten">Atur</Link>
      </div>
      {status ? (
        <>
          <p className={status.left < 0 ? 'figure expense' : 'figure'}>
            {status.left < 0 ? `Lewat ${formatRupiah(-status.left)}` : `Sisa ${formatRupiah(status.left)}`}
          </p>
          <p className="muted">
            Terpakai {formatRupiah(status.spent)} dari {formatRupiah(status.daily)} · {status.pocket.name} · {status.days} hari lagi, sampai {formatDate(data.allowance.until)}
          </p>
        </>
      ) : (
        <p className="muted">Periode jatah sudah lewat atau kantongnya sudah tidak ada.</p>
      )}
    </section>
  )
}

export default AllowanceCard
