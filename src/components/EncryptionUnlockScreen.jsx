import { useState } from 'react'
import { Eye, EyeOff, Shield } from 'lucide-react'
import { useEncryption } from '../context/EncryptionContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { MIN_PASSPHRASE_LENGTH } from '../lib/encryption.js'

export default function EncryptionUnlockScreen() {
  const { user } = useAuth()
  const { unlockWithPassphrase } = useEncryption()
  const configured = Boolean(
    user?.user_metadata?.securevault_e2ee_salt || user?.user_metadata?.securevault_e2ee_verifier,
  )
  const [passphrase, setPassphrase] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassphrase, setShowPassphrase] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
      setError('Please enter at least 8 characters.')
      return
    }
    if (!configured && passphrase !== confirm) {
      setError('The passphrases do not match.')
      return
    }

    setBusy(true)
    try {
      await unlockWithPassphrase(passphrase)
    } catch (unlockError) {
      setError(unlockError?.message || 'Could not unlock encryption.')
    } finally {
      setBusy(false)
      setPassphrase('')
      setConfirm('')
    }
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-x-hidden bg-ink-950 px-5 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.18),_transparent_52%),radial-gradient(ellipse_at_bottom,_rgba(52,211,153,0.1),_transparent_48%)]"
      />
      <section className="glass-panel relative w-full max-w-app rounded-3xl p-5">
        <div className="mb-5 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/20 text-accent-bright">
            <Shield size={26} />
          </span>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
            SecureVault encryption
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-white">
            {configured ? 'Unlock your encrypted vault' : 'Set up encryption'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {configured
              ? 'Enter your encryption passphrase. Your App Lock PIN and biometrics do not replace it.'
              : 'Create a unique passphrase of at least 8 characters. It is never stored, and cannot be recovered if forgotten.'}
          </p>
        </div>

        <form className="space-y-3" onSubmit={submit}>
          <div className="relative">
            <input
              type={configured || !showPassphrase ? 'password' : 'text'}
              autoComplete={configured ? 'current-password' : 'new-password'}
              value={passphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              required
              placeholder="Encryption passphrase"
              className="w-full rounded-2xl border border-white/10 bg-ink-900 px-3 py-3 pr-12 text-sm text-white outline-none placeholder:text-slate-500"
            />
            {!configured ? (
              <button
                type="button"
                onClick={() => setShowPassphrase((visible) => !visible)}
                aria-label={showPassphrase ? 'Hide encryption passphrase' : 'Show encryption passphrase'}
                className="absolute inset-y-0 right-0 flex items-center rounded-r-2xl px-3 text-slate-400 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-bright"
              >
                {showPassphrase ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            ) : null}
          </div>
          {!configured ? (
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                required
                placeholder="Confirm Passphrase"
                className="w-full rounded-2xl border border-white/10 bg-ink-900 px-3 py-3 pr-12 text-sm text-white outline-none placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((visible) => !visible)}
                aria-label={showConfirm ? 'Hide confirmation passphrase' : 'Show confirmation passphrase'}
                className="absolute inset-y-0 right-0 flex items-center rounded-r-2xl px-3 text-slate-400 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-bright"
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          ) : null}
          {error ? <p className="text-sm text-rose-300">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-2xl bg-accent py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'Unlocking…' : configured ? 'Unlock vault' : 'Create encrypted vault'}
          </button>
        </form>
      </section>
    </main>
  )
}
