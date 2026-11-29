import { useMemo, useState } from 'react'
import { Delete, Fingerprint, Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLock } from '../context/LockContext.jsx'
import { pinLengthFor } from '../lib/pin.js'
import LockMethodSetup from './LockMethodSetup.jsx'
import PatternPad from './PatternPad.jsx'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del']

export default function PinLockScreen() {
  const { user } = useAuth()
  const { hasPin, lockType, setupLock, checkPin, tryBiometric, supportsBiometric } = useLock()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [resetKey, setResetKey] = useState(0)

  const pinLength = pinLengthFor(lockType)
  const pattern = hasPin && lockType === 'pattern'

  const title = useMemo(() => {
    if (!hasPin) return 'Set up App Lock'
    return 'Unlock SecureVault'
  }, [hasPin])

  async function complete(nextValue) {
    setBusy(true)
    const ok = await checkPin(nextValue)
    setBusy(false)
    if (!ok) {
      setError(pattern ? 'Incorrect pattern.' : 'Incorrect PIN.')
      setValue('')
      setResetKey((key) => key + 1)
    }
  }

  function press(key) {
    if (busy || !key) return
    setError('')
    if (key === 'del') {
      setValue((current) => current.slice(0, -1))
      return
    }
    if (value.length >= pinLength) return
    const next = value + key
    setValue(next)
    if (next.length === pinLength) void complete(next)
  }

  async function onPattern(secret) {
    if (busy) return
    if (secret.split('-').filter(Boolean).length < 4) {
      setError('Connect at least 4 dots.')
      setResetKey((key) => key + 1)
      return
    }
    setError('')
    await complete(secret)
  }

  async function onBiometric() {
    setError('')
    setBusy(true)
    const result = await tryBiometric(user?.id || user?.email || 'vault-user')
    setBusy(false)
    if (!result.ok) {
      setError('Biometrics unavailable. Enter your PIN instead.')
    }
  }

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-ink-950">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.18),_transparent_52%),radial-gradient(ellipse_at_bottom,_rgba(52,211,153,0.1),_transparent_48%)]"
      />
      <main
        className="relative mx-auto flex min-h-dvh w-full max-w-app flex-col px-5"
        style={{
          paddingTop: 'max(2.5rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        }}
      >
        <div className="mb-6 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/20 text-accent-bright shadow-[0_0_28px_rgba(59,130,246,0.35)]">
            <Shield size={26} />
          </span>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
            SecureVault
          </p>
          <h1 className="mt-2 text-[1.65rem] font-semibold tracking-tight text-white">{title}</h1>
          {hasPin ? (
            <p className="mt-1 text-sm text-slate-400">
              {pattern ? 'Draw your pattern to open the vault.' : 'Enter your PIN to open the vault.'}
            </p>
          ) : null}
        </div>

        {!hasPin ? (
          <div className="glass-panel rounded-3xl p-4">
            <LockMethodSetup
              busy={busy}
              onSave={async (type, secret) => {
                setBusy(true)
                await setupLock(type, secret)
                setBusy(false)
              }}
            />
          </div>
        ) : pattern ? (
          <>
            <PatternPad disabled={busy} resetKey={resetKey} onComplete={(secret) => void onPattern(secret)} />
            {error ? (
              <p className="mt-4 text-center text-sm text-rose-300">{error}</p>
            ) : (
              <p className="mt-4 text-center text-sm text-transparent">.</p>
            )}
          </>
        ) : (
          <>
            <div className="mb-6 flex justify-center gap-3">
              {Array.from({ length: pinLength }).map((_, index) => (
                <span
                  key={index}
                  className={`h-3.5 w-3.5 rounded-full border transition-all duration-200 ${
                    index < value.length
                      ? 'border-accent-bright bg-accent-bright shadow-[0_0_12px_rgba(91,163,255,0.8)]'
                      : 'border-white/20 bg-white/5'
                  }`}
                />
              ))}
            </div>
            {error ? (
              <p className="mb-4 text-center text-sm text-rose-300">{error}</p>
            ) : (
              <p className="mb-4 text-center text-sm text-transparent">.</p>
            )}
            <div className="glass-panel mx-auto grid w-full max-w-[320px] grid-cols-3 gap-2 rounded-3xl p-3">
              {KEYS.map((key, index) =>
                key === '' ? (
                  <span key={`empty-${index}`} />
                ) : (
                  <button
                    key={key}
                    type="button"
                    disabled={busy}
                    onClick={() => press(key)}
                    className="flex h-16 items-center justify-center rounded-2xl text-xl font-medium text-white transition-colors hover:bg-white/10 disabled:opacity-50"
                  >
                    {key === 'del' ? <Delete size={20} /> : key}
                  </button>
                ),
              )}
            </div>
          </>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={onBiometric}
          className="mt-5 flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 py-3 text-sm font-medium text-slate-200 disabled:opacity-50"
        >
          <Fingerprint size={18} className="text-mint" />
          Use Biometric / Face ID
        </button>
        <p className="mt-2 text-center text-xs text-slate-500">
          {supportsBiometric
            ? 'PIN or biometrics unlock App Lock only. Your encryption passphrase is also required.'
            : 'PIN unlocks App Lock only. Your encryption passphrase is also required.'}
        </p>
      </main>
    </div>
  )
}
