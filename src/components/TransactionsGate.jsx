import { Outlet } from 'react-router'
import { useTransactions } from '../lib/useTransactions.js'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import Loading from './Loading.jsx'

// Loads the transactions once for the pages nested under this route.
function TransactionsGate() {
  const data = useTransactions()
  return (
    <>
      {data.error && (
        <Alert>
          {data.error} <Button variant="link" onClick={data.load}>Coba lagi</Button>
        </Alert>
      )}
      {data.transactions === null ? !data.error && <Loading /> : <Outlet context={data} />}
    </>
  )
}

export default TransactionsGate
