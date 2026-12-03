import { useOutletContext } from 'react-router'
import SettingsPanels from './SettingsPanels.jsx'

function Settings() {
  const { transactions, pocketNames } = useOutletContext()

  return (
    <>
      <h1>Pengaturan</h1>
      <SettingsPanels transactions={transactions} pocketNames={pocketNames} />
    </>
  )
}

export default Settings
