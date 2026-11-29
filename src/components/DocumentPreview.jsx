import { useEffect, useState } from 'react'
import { Download, Trash2, X } from 'lucide-react'
import { downloadBlobFile } from '../lib/download.js'
import { downloadDocumentFile, isPdfFile } from '../lib/documents.js'

export default function DocumentPreview({ doc, encryptionKey, busy, onClose, onDelete }) {
  const [downloading, setDownloading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let objectUrl = ''
    setPreviewUrl('')
    setFile(null)
    setError('')
    if (!doc) return undefined

    downloadDocumentFile(doc, encryptionKey)
      .then((decryptedFile) => {
        if (!active) return
        objectUrl = URL.createObjectURL(decryptedFile)
        setFile(decryptedFile)
        setPreviewUrl(objectUrl)
      })
      .catch((downloadError) => {
        if (active) setError(downloadError?.message || 'Could not decrypt this document.')
      })

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [doc, encryptionKey])

  if (!doc) return null

  const pdf = isPdfFile(doc.file_url)

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-ink-950">
      <div
        className="flex items-center justify-between gap-3 px-4 pb-3"
        style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
      >
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-white">{doc.title}</h2>
          <p className="truncate text-xs text-slate-400">{doc.category}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-white/10 p-2 text-white"
          aria-label="Close preview"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center bg-black/40 px-3">
        {pdf ? (
          previewUrl ? (
            <iframe
              title={doc.title}
              src={previewUrl}
              className="h-full w-full rounded-2xl border border-white/10 bg-ink-900"
            />
          ) : null
        ) : (
          previewUrl ? (
            <img src={previewUrl} alt={doc.title} className="max-h-full max-w-full object-contain" />
          ) : null
        )}
        {!previewUrl && !error ? <p className="text-sm text-slate-400">Decrypting document…</p> : null}
        {error ? <p className="max-w-md text-center text-sm text-rose-300">{error}</p> : null}
      </div>

      <div
        className="grid grid-cols-2 gap-2 px-4 pt-3"
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          disabled={downloading || !file}
          onClick={async () => {
            setDownloading(true)
            try {
              downloadBlobFile(file, doc.title, doc.file_url)
            } catch {
              setError('Could not download this document.')
            } finally {
              setDownloading(false)
            }
          }}
          className="flex items-center justify-center gap-2 rounded-2xl bg-accent py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Download size={16} />
          {downloading ? 'Saving…' : file ? 'Download' : 'Decrypting…'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onDelete}
          className="flex items-center justify-center gap-2 rounded-2xl bg-rose-500 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Trash2 size={16} />
          {busy ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </div>
  )
}
