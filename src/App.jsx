import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import { useLock } from './context/LockContext.jsx'
import { useEncryption } from './context/EncryptionContext.jsx'
import Splash from './components/Splash.jsx'
import PinLockScreen from './components/PinLockScreen.jsx'
import EncryptionUnlockScreen from './components/EncryptionUnlockScreen.jsx'
import MainLayout from './layouts/MainLayout.jsx'
import Auth from './pages/Auth.jsx'
import Home from './pages/Home.jsx'
import Documents from './pages/Documents.jsx'
import Passwords from './pages/Passwords.jsx'
import Music from './pages/Music.jsx'
import Settings from './pages/Settings.jsx'

export default function App() {
  const { user, loading } = useAuth()
  const { enabled, locked } = useLock()
  const { key } = useEncryption()

  if (loading) return <Splash />
  if (!user) return <Auth />
  if (enabled && locked) return <PinLockScreen />
  if (!key) return <EncryptionUnlockScreen />

  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="/passwords" element={<Passwords />} />
        <Route path="/music" element={<Music />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
