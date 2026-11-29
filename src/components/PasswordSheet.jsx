import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

export default function PasswordSheet({ open, item, busy, onClose, onSubmit }) {
  const [heading, setHeading] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setHeading(item?.heading || '')
    setContent(item?.content || '')
    setError('')
  }, [open, item])

  if (!open) return null

  async function handleSubmit(event) {
    event.preventDefault()
    if (!heading.trim()) {
      setError('Add a heading, like Gmail or Bank.')
      return
    }
    if (!content.trim()) {
      setError('Add the password or note.')
      return
    }
    const result = await onSubmit({
      heading: heading.trim(),
      content: content.trim(),
    })
    if (!result?.ok) return
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 px-3 pb-6 pt-10 backdrop-blur-sm sm:items-center">
      <div className="glass-panel w-full max-w-app rounded-3xl p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {item ? 'Edit password' : 'Add password'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Store a heading and the secret note behind it.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-full p-1 text-slate-400"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form className="space-y-3" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">Heading</span>
            <input
              type="text"
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="Gmail, Bank, Instagram"
              className="w-full rounded-2xl border border-white/10 bg-ink-900 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">Content</span>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={4}
              placeholder="Password or private note"
              className="w-full resize-none rounded-2xl border border-white/10 bg-ink-900 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500"
            />
          </label>

          {error ? <p className="text-sm text-rose-300">{error}</p> : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-2xl bg-accent py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'Saving…' : item ? 'Save changes' : 'Save password'}
          </button>
        </form>
      </div>
    </div>
  )
}
