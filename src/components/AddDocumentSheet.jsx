import { useRef, useState } from 'react'
import { FileUp, X } from 'lucide-react'
import { useDocumentDraft } from '../context/DocumentDraftContext.jsx'
import { useLock } from '../context/LockContext.jsx'

const CATEGORIES = ['ID Cards', 'Financial', 'Medical', 'Personal', 'Other']

export default function AddDocumentSheet({ open, busy, onClose, onSubmit }) {
  const inputRef = useRef(null)
  const draft = useDocumentDraft()
  const { beginFilePicker, endFilePicker } = useLock()
  const [error, setError] = useState('')
  const file = draft.fileRef.current

  if (!open) return null

  function reset() {
    draft.clear()
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  function handleClose() {
    if (busy) return
    reset()
    onClose()
  }

  function openPicker() {
    beginFilePicker()
    window.setTimeout(() => {
      window.addEventListener(
        'focus',
        () => {
          endFilePicker()
        },
        { once: true },
      )
    }, 400)
    inputRef.current?.click()
  }

  function handleFile(event) {
    endFilePicker()
    const next = event.target.files?.[0]
    if (!next) return
    const allowed = next.type.startsWith('image/') || next.type === 'application/pdf'
    if (!allowed) {
      setError('Please choose an image or PDF.')
      draft.setFile(null)
      return
    }
    setError('')
    draft.setFile(next)
    if (!draft.title.trim()) {
      draft.setTitle(next.name.replace(/\.[^.]+$/, ''))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const selected = draft.fileRef.current
    if (!selected) {
      setError('Choose an image or PDF to upload.')
      return
    }
    if (!draft.title.trim()) {
      setError('Give this document a title.')
      return
    }
    const result = await onSubmit({
      file: selected,
      title: draft.title.trim(),
      category: draft.category,
    })
    if (result?.ok) {
      reset()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 px-3 pb-6 pt-10 backdrop-blur-sm sm:items-center">
      <div className="glass-panel w-full max-w-app rounded-3xl p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Add document</h2>
            <p className="mt-1 text-sm text-slate-400">Upload an image or PDF to your vault.</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full p-1 text-slate-400"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form className="space-y-3" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={handleFile}
          />

          <button
            type="button"
            onClick={openPicker}
            className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-white/15 bg-ink-900 px-4 py-4 text-left"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent/15 text-accent-bright">
              <FileUp size={18} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-white">
                {file || draft.fileName ? draft.fileName : 'Choose file'}
              </span>
              <span className="block text-xs text-slate-400">Images or PDF from this device</span>
            </span>
          </button>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">Title</span>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => draft.setTitle(e.target.value)}
              placeholder="Passport scan"
              className="w-full rounded-2xl border border-white/10 bg-ink-900 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">Category</span>
            <select
              value={draft.category}
              onChange={(e) => draft.setCategory(e.target.value)}
              className="w-full appearance-none rounded-2xl border border-white/10 bg-ink-900 px-3 py-3 text-sm text-white outline-none"
            >
              {CATEGORIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          {error ? <p className="text-sm text-rose-300">{error}</p> : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-2xl bg-accent py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'Uploading…' : 'Save document'}
          </button>
        </form>
      </div>
    </div>
  )
}
