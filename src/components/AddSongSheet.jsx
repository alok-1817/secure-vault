import { useRef, useState } from 'react'
import { Music, X } from 'lucide-react'
import { useLock } from '../context/LockContext.jsx'
import { useSongDraft } from '../context/SongDraftContext.jsx'
import { isAudioFile } from '../lib/songs.js'

export default function AddSongSheet({ open, busy, onClose, onSubmit }) {
  const inputRef = useRef(null)
  const draft = useSongDraft()
  const { beginFilePicker, endFilePicker } = useLock()
  const [error, setError] = useState('')

  if (!open) return null

  function reset() {
    draft.clear()
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  function openPicker() {
    beginFilePicker()
    window.setTimeout(() => {
      window.addEventListener('focus', () => endFilePicker(), { once: true })
    }, 400)
    inputRef.current?.click()
  }

  function handleFile(event) {
    endFilePicker()
    const next = event.target.files?.[0]
    if (!next) return
    if (!isAudioFile(next)) {
      setError('Please choose an MP3, WAV, or M4A file.')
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
      setError('Choose an audio file to upload.')
      return
    }
    if (!draft.title.trim()) {
      setError('Give this song a title.')
      return
    }
    const result = await onSubmit({
      file: selected,
      title: draft.title.trim(),
      artist: draft.artist.trim(),
    })
    if (result?.ok) reset()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 px-3 pb-6 pt-10 backdrop-blur-sm sm:items-center">
      <div className="glass-panel w-full max-w-app rounded-3xl p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Add song</h2>
            <p className="mt-1 text-sm text-slate-400">Upload an MP3, WAV, or M4A file.</p>
          </div>
          <button type="button" onClick={() => !busy && (reset(), onClose())} className="rounded-full p-1 text-slate-400" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <form className="space-y-3" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="file"
            accept="audio/mpeg,audio/wav,audio/mp4,audio/x-m4a,.mp3,.wav,.m4a"
            className="hidden"
            onChange={handleFile}
          />
          <button
            type="button"
            onClick={openPicker}
            className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-white/15 bg-ink-900 px-4 py-4 text-left"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent/15 text-accent-bright">
              <Music size={18} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-white">
                {draft.fileName || 'Choose audio file'}
              </span>
              <span className="block text-xs text-slate-400">MP3, WAV, or M4A</span>
            </span>
          </button>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">Song title</span>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => draft.setTitle(e.target.value)}
              placeholder="Midnight Drive"
              className="w-full rounded-2xl border border-white/10 bg-ink-900 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">Artist</span>
            <input
              type="text"
              value={draft.artist}
              onChange={(e) => draft.setArtist(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-2xl border border-white/10 bg-ink-900 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500"
            />
          </label>
          {error ? <p className="text-sm text-rose-300">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-2xl bg-accent py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'Uploading…' : 'Save song'}
          </button>
        </form>
      </div>
    </div>
  )
}
