import Button from '../../components/Button.jsx'
import Report from './Report.jsx'

// Shown on the settings page and, on narrow screens, at the bottom of the profile page.
function SettingsPanels({ transactions, pocketNames, className = '' }) {
  return (
    <div className={`settings ${className}`}>
      <section className="panel export">
        <div>
          <h2>Export PDF</h2>
          <p className="muted">
            {transactions.length} transaksi. Di jendela cetak, pilih &quot;Simpan sebagai PDF&quot;. Nominal di PDF tidak disamarkan.
          </p>
        </div>
        <Button variant="primary" disabled={transactions.length === 0} onClick={() => window.print()}>Export PDF</Button>
      </section>
      <section className="panel about">
        <img className="brand-mark" src="/favicon.svg" alt="" />
        <div>
          <h2>Kantongku</h2>
          <p className="muted">Versi {__APP_VERSION__}</p>
        </div>
      </section>
      <Report transactions={transactions} pocketNames={pocketNames} />
    </div>
  )
}

export default SettingsPanels
