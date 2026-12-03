import Alert from '../../components/Alert.jsx'
import Button from '../../components/Button.jsx'
import { useTransactions } from '../../lib/useTransactions.js'
import SettingsPanels from '../Settings/SettingsPanels.jsx'

// Loads its own data so the profile and logout stay usable if transactions fail to load.
function ProfileSettings() {
  const { transactions, pocketNames, error, load } = useTransactions()

  if (transactions === null) {
    return error ? (
      <div className="profile-settings">
        <Alert>{error} <Button variant="link" onClick={load}>Coba lagi</Button></Alert>
      </div>
    ) : null
  }
  return <SettingsPanels className="profile-settings" transactions={transactions} pocketNames={pocketNames} />
}

export default ProfileSettings
