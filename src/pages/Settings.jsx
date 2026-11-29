import { useState } from 'react'
import { ChevronRight, Info, LogOut, Lock, Shield, X } from 'lucide-react'
import LockMethodSetup from '../components/LockMethodSetup.jsx'
import ScreenHeader from '../components/ScreenHeader.jsx'
import ToggleSwitch from '../components/ToggleSwitch.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useLock } from '../context/LockContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { friendlyAuthError } from '../lib/authErrors.js'

const LOCK_LABELS = {
  pin4: '4-Digit PIN',
  pin6: '6-Digit PIN',
  pattern: 'Pattern Lock',
}

export default function Settings() {
  const { user, signOut, updatePassword } = useAuth()
  const { enabled: lockEnabled, setEnabled: setLockOn, lockType, setupLock } = useLock()
  const toast = useToast()
  const [panel, setPanel] = useState(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleLogout() {
    setBusy(true)
    setError('')
    const { error: logoutError } = await signOut()
    setBusy(false)
    if (logoutError) {
      setPanel('logout')
      setError(friendlyAuthError(logoutError))
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setBusy(true)
    const { error: updateError } = await updatePassword(password)
    setBusy(false)

    if (updateError) {
      setError(friendlyAuthError(updateError))
      return
    }

    setPassword('')
    setConfirm('')
    setNotice('Password updated.')
  }

  const rows = [
    {
      id: 'change-password',
      label: 'Change Password',
      hint: 'Update your account password',
      icon: Lock,
      tone: 'bg-accent/15 text-accent-bright',
      onClick: () => {
        setPanel('password')
        setError('')
        setNotice('')
      },
    },
    {
      id: 'logout',
      label: 'Logout',
      hint: 'Lock the vault on this device',
      icon: LogOut,
      tone: 'bg-rose-500/15 text-rose-300',
      onClick: () => {
        setPanel('logout')
        setError('')
      },
    },
    {
      id: 'app-info',
      label: 'App Info',
      hint: 'Version 0.1.0 · PWA',
      icon: Info,
      tone: 'bg-mint/15 text-mint',
      onClick: () => setPanel('info'),
    },
  ]

  return (
    <main className="screen-pad">
      <ScreenHeader
        title="Settings"
        subtitle={user?.email ? `Signed in as ${user.email}` : 'Account, security, and about.'}
      />

      <div className="glass-panel mb-3 flex items-center gap-3 rounded-3xl px-4 py-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent/15 text-accent-bright">
          <Shield size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-white">App Lock</span>
          <span className="block text-xs text-slate-400">
            A convenience lock for this device
          </span>
        </span>
        <ToggleSwitch
          checked={lockEnabled}
          onChange={setLockOn}
          label="App Lock"
        />
      </div>

      <div
        role="note"
        className="mb-4 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm leading-relaxed text-amber-100"
      >
        <p className="font-semibold">
          ⚠️ Zero-Knowledge Security
        </p>
        <p className="mt-1">
          Your data is encrypted on your device. If you forget your encryption passphrase, your data
          cannot be recovered by anyone. Your App Lock PIN is separate and cannot decrypt your data.
        </p>
      </div>

      <button
        type="button"
        onClick={() => setPanel('lock-method')}
        className="glass-panel mb-3 flex w-full items-center gap-3 rounded-3xl px-4 py-4 text-left"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-mint/15 text-mint">
          <Lock size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-white">Change Lock Method</span>
          <span className="block text-xs text-slate-400">
            Current: {LOCK_LABELS[lockType] || '6-Digit PIN'}
          </span>
        </span>
        <ChevronRight size={16} className="text-slate-500" />
      </button>

      <div className="glass-panel overflow-hidden rounded-3xl">
        {rows.map((row, index) => {
          const Icon = row.icon
          return (
            <button
              key={row.id}
              type="button"
              onClick={row.onClick}
              className={[
                'flex w-full items-center gap-3 px-4 py-4 text-left transition-colors duration-200 hover:bg-white/[0.03]',
                index < rows.length - 1 ? 'border-b border-white/10' : '',
              ].join(' ')}
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${row.tone}`}>
                <Icon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-white">{row.label}</span>
                <span className="block text-xs text-slate-400">{row.hint}</span>
              </span>
              <ChevronRight size={16} className="text-slate-500" />
            </button>
          )
        })}
      </div>

      {panel ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 px-3 pb-6 pt-10 backdrop-blur-sm sm:items-center">
          <div className="glass-panel w-full max-w-app rounded-3xl p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold text-white">
                {panel === 'password' && 'Change password'}
                {panel === 'logout' && 'Log out'}
                {panel === 'info' && 'App info'}
                {panel === 'lock-method' && 'Change lock method'}
              </h2>
              <button
                type="button"
                onClick={() => setPanel(null)}
                className="rounded-full p-1 text-slate-400"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {panel === 'password' ? (
              <form className="space-y-3" onSubmit={handleChangePassword}>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="New password"
                  className="w-full rounded-2xl border border-white/10 bg-ink-900 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500"
                />
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full rounded-2xl border border-white/10 bg-ink-900 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500"
                />
                {error ? <p className="text-sm text-rose-300">{error}</p> : null}
                {notice ? <p className="text-sm text-mint">{notice}</p> : null}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-2xl bg-accent py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {busy ? 'Updating…' : 'Save password'}
                </button>
              </form>
            ) : null}

            {panel === 'logout' ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-400">
                  This will sign you out and lock the vault on this device.
                </p>
                {error ? <p className="text-sm text-rose-300">{error}</p> : null}
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLogout}
                  className="w-full rounded-2xl bg-rose-500 py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {busy ? 'Signing out…' : 'Log out'}
                </button>
              </div>
            ) : null}

            {panel === 'lock-method' ? (
              <div className="max-h-[70dvh] overflow-y-auto">
                <LockMethodSetup
                  busy={busy}
                  onCancel={() => setPanel(null)}
                  onSave={async (type, secret) => {
                    setBusy(true)
                    await setupLock(type, secret)
                    setBusy(false)
                    setPanel(null)
                    toast.success('Lock method updated.')
                  }}
                />
              </div>
            ) : null}

            {panel === 'info' ? (
              <p className="text-sm leading-relaxed text-slate-400">
                SecureVault 0.1.0 — a personal PWA for documents and passwords, with a PIN lock
                and Supabase authentication.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </main>
  )
}
