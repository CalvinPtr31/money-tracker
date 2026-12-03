import { MAIN_NAME } from '../lib/pockets.js'
import { formatRupiah } from '../lib/transactions.js'

// <option> list of the main pocket plus the others; the main pocket has value "".
function PocketOptions({ wallet, exclude }) {
  const all = [{ id: '', name: MAIN_NAME, balance: wallet.main }, ...wallet.pockets]
  return all
    .filter((p) => p.id !== exclude)
    .map((p) => <option key={p.id} value={p.id}>{p.name} ({formatRupiah(p.balance)})</option>)
}

export default PocketOptions
