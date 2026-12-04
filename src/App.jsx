import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import AppLayout from './components/AppLayout.jsx'
import Loading from './components/Loading.jsx'
import LockGate from './components/LockGate.jsx'
import TransactionsGate from './components/TransactionsGate.jsx'
import { recovery, supabase } from './lib/supabase.js'
import Assistant from './pages/Assistant/Assistant.jsx'
import Auth from './pages/Auth/Auth.jsx'
import NewPassword from './pages/Auth/NewPassword.jsx'
import Categories from './pages/Profile/Categories.jsx'
import DeleteData from './pages/Profile/DeleteData.jsx'
import EditProfile from './pages/Profile/EditProfile.jsx'
import Help from './pages/Profile/Help.jsx'
import Overview from './pages/Overview/Overview.jsx'
import Profile from './pages/Profile/Profile.jsx'
import Targets from './pages/Targets/Targets.jsx'
import Transactions from './pages/Transactions/Transactions.jsx'
import './styles/App.css'

function App() {
  const [session, setSession] = useState(undefined)

  const [recovering, setRecovering] = useState(false)

  useEffect(() => {
    // Fires once with the stored session, then on every login and logout.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setRecovering(recovery.pending)
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <Loading />
  if (!session) return <Auth />
  if (recovering) return <NewPassword />

  return (
    <LockGate key={session.user.id} user={session.user}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout user={session.user} />}>
            <Route element={<TransactionsGate />}>
              <Route index element={<Overview user={session.user} />} />
              <Route path="transaksi" element={<Transactions />} />
              <Route path="target" element={<Targets />} />
              <Route path="asisten" element={<Assistant user={session.user} />} />
              <Route path="profil/kategori" element={<Categories />} />
            </Route>
            <Route path="profil" element={<Profile user={session.user} />} />
            <Route path="profil/ubah" element={<EditProfile user={session.user} />} />
            <Route path="profil/bantuan" element={<Help />} />
            <Route path="profil/hapus" element={<DeleteData user={session.user} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </LockGate>
  )
}

export default App
