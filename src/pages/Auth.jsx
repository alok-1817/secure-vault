import { useState } from 'react'
import { Eye, EyeOff, Lock, Mail, Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { friendlyAuthError } from '../lib/authErrors.js'

export default function Auth() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const isLogin = mode === 'login'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (!email.trim() || !password) {
      setError('Enter both email and password to continue.')
      return
    }

    if (!isLogin && password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setBusy(true)
    const action = isLogin ? signIn : signUp
    const { data, error: authError } = await action(email.trim(), password)
    setBusy(false)

    if (authError) {
      setError(friendlyAuthError(authError))
      return
    }

    if (!isLogin && !data.session) {
      setNotice('Account created. Check your email to confirm, then sign in.')
      setMode('login')
      setPassword('')
    }
  }

  function switchMode(next) {
    setMode(next)
    setError('')
    setNotice('')
  }

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-ink-950">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.18),_transparent_52%),radial-gradient(ellipse_at_bottom,_rgba(52,211,153,0.1),_transparent_48%)]"
      />
      <main
        className="relative mx-auto flex min-h-dvh w-full max-w-app flex-col justify-center px-5 py-10"
        style={{
          paddingTop: 'max(2.5rem, env(safe-area-inset-top))',
          paddingBottom: 'max(2rem, env(safe-area-inset-bottom))',
        }}
      >
        <div className="mb-8 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/20 text-accent-bright shadow-[0_0_28px_rgba(59,130,246,0.35)]">
            <Shield size={26} />
          </span>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
            Secure Vault
          </p>
          <h1 className="mt-2 text-[1.75rem] font-semibold tracking-tight text-white">
            {isLogin ? 'Welcome back' : 'Create your vault'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {isLogin ? 'Sign in to unlock your private space.' : 'Register with email to get started.'}
          </p>
        </div>

        <div className="glass-panel mb-5 grid grid-cols-2 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`rounded-xl py-2.5 text-sm font-medium transition-all duration-300 ${
              isLogin ? 'bg-accent text-white shadow-fab' : 'text-slate-400'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`rounded-xl py-2.5 text-sm font-medium transition-all duration-300 ${
              !isLogin ? 'bg-accent text-white shadow-fab' : 'text-slate-400'
            }`}
          >
            Register
          </button>
        </div>

        <form className="glass-panel space-y-4 rounded-3xl p-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">Email</span>
            <span className="flex items-center gap-2 rounded-2xl border border-white/10 bg-ink-900 px-3 py-3">
              <Mail size={16} className="shrink-0 text-slate-500" />
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">Password</span>
            <span className="flex items-center gap-2 rounded-2xl border border-white/10 bg-ink-900 px-3 py-3">
              <Lock size={16} className="shrink-0 text-slate-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isLogin ? 'Your password' : 'At least 6 characters'}
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="text-slate-500"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>

          {error ? (
            <p className="rounded-2xl bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>
          ) : null}
          {notice ? (
            <p className="rounded-2xl bg-mint/10 px-3 py-2 text-sm text-mint">{notice}</p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-2xl bg-accent py-3 text-sm font-semibold text-white transition-transform duration-200 enabled:active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? 'Please wait…' : isLogin ? 'Unlock vault' : 'Create account'}
          </button>
        </form>
      </main>
    </div>
  )
}
