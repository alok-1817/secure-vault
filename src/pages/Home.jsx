import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, KeyRound, ShieldCheck, Sparkles } from 'lucide-react'
import ScreenHeader from '../components/ScreenHeader.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useEncryption } from '../context/EncryptionContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { listDocuments } from '../lib/documents.js'
import { listPasswords } from '../lib/passwords.js'

export default function Home() {
  const { user } = useAuth()
  const { key } = useEncryption()
  const toast = useToast()
  const name = user?.email?.split('@')[0] || 'there'
  const [documentCount, setDocumentCount] = useState(0)
  const [passwordCount, setPasswordCount] = useState(0)

  useEffect(() => {
    if (!user || !key) return undefined
    let active = true
    Promise.all([listDocuments(user.id, key), listPasswords(user.id, key)])
      .then(([documents, passwords]) => {
        if (documents.error) throw documents.error
        if (passwords.error) throw passwords.error
        if (!active) return
        setDocumentCount(documents.data?.length || 0)
        setPasswordCount(passwords.data?.length || 0)
      })
      .catch((error) => {
        if (active) toast.error(error?.message || 'Could not load your vault summary.')
      })
    return () => {
      active = false
    }
  }, [user, key, toast])

  return (
    <main className="screen-pad">
      <ScreenHeader
        eyebrow="Secure Vault"
        title={`Welcome, ${name}`}
        subtitle="Your private space for files and credentials."
      />

      <section className="mb-5 grid grid-cols-2 gap-3">
        <SummaryCard
          to="/documents"
          icon={FileText}
          label="Documents Saved"
          value={documentCount}
          glow="bg-accent/20 text-accent-bright"
        />
        <SummaryCard
          to="/passwords"
          icon={KeyRound}
          label="Passwords Saved"
          value={passwordCount}
          glow="bg-mint/20 text-mint"
        />
      </section>

      <section className="glass-panel mb-5 rounded-3xl p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-white">
          <Sparkles size={16} className="text-accent-bright" />
          Quick actions
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/documents"
            className="rounded-2xl bg-accent px-4 py-3 text-center text-sm font-semibold text-white transition-transform duration-200 active:scale-[0.98]"
          >
            Add Document
          </Link>
          <Link
            to="/passwords"
            className="rounded-2xl bg-mint px-4 py-3 text-center text-sm font-semibold text-ink-950 transition-transform duration-200 active:scale-[0.98]"
          >
            Add Password
          </Link>
        </div>
      </section>

      <section className="glass-panel flex items-start gap-3 rounded-3xl p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-mint/15 text-mint">
          <ShieldCheck size={20} />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-white">End-to-end encrypted</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-400">
            Your content is encrypted on this device before it reaches cloud storage.
          </p>
        </div>
      </section>
    </main>
  )
}

function SummaryCard({ to, icon: Icon, label, value, glow }) {
  return (
    <Link
      to={to}
      className="glass-panel rounded-3xl p-4 transition-transform duration-200 active:scale-[0.98]"
    >
      <span className={`mb-6 inline-flex h-10 w-10 items-center justify-center rounded-2xl ${glow}`}>
        <Icon size={18} />
      </span>
      <p className="text-3xl font-semibold tracking-tight text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{label}</p>
    </Link>
  )
}
