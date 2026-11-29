import { useCallback, useEffect, useState } from 'react'
import { FileImage, FileText } from 'lucide-react'
import AddDocumentSheet from '../components/AddDocumentSheet.jsx'
import DocumentPreview from '../components/DocumentPreview.jsx'
import Fab from '../components/Fab.jsx'
import ScreenHeader from '../components/ScreenHeader.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useDocumentDraft } from '../context/DocumentDraftContext.jsx'
import { useLock } from '../context/LockContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useEncryption } from '../context/EncryptionContext.jsx'
import { getCachedList, isNetworkError, saveCachedList } from '../lib/offlineCache.js'
import {
  deleteDocument,
  friendlyDocumentError,
  isPdfFile,
  listDocuments,
  uploadDocument,
} from '../lib/documents.js'

export default function Documents() {
  const { user } = useAuth()
  const toast = useToast()
  const { key } = useEncryption()
  const draft = useDocumentDraft()
  const { beginUpload, endUpload } = useLock()
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [offlineMode, setOfflineMode] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const refresh = useCallback(async () => {
    if (!user) return
    let result
    try {
      result = await listDocuments(user.id, key)
    } catch (error) {
      result = { error }
    }
    const { data, error } = result
    if (error) {
      if (isNetworkError(error)) {
        try {
          const cached = await getCachedList('cached_documents', user.id, key)
          if (cached) {
            setDocuments(cached)
            setOfflineMode(true)
          } else {
            setOfflineMode(false)
            toast.error(friendlyDocumentError(error))
            setDocuments([])
          }
        } catch {
          setOfflineMode(false)
          toast.error('Could not read the offline document cache.')
          setDocuments([])
        }
      } else {
        setOfflineMode(false)
        toast.error(friendlyDocumentError(error))
        setDocuments([])
      }
    } else {
      const currentDocuments = data || []
      setDocuments(currentDocuments)
      setOfflineMode(false)
      try {
        await saveCachedList('cached_documents', user.id, currentDocuments, key)
      } catch {
        toast.error('Documents loaded, but could not be saved for offline use.')
      }
    }
    setLoading(false)
  }, [toast, user, key])

  useEffect(() => {
    refresh()
  }, [refresh])

  async function handleUpload({ file, title, category }) {
    setUploading(true)
    beginUpload()
    let data
    let error
    try {
      const result = await uploadDocument({
        userId: user.id,
        file,
        title,
        category,
        encryptionKey: key,
      })
      data = result.data
      error = result.error
    } catch (uploadError) {
      error = uploadError
    } finally {
      endUpload()
      setUploading(false)
    }

    if (error) {
      toast.error(friendlyDocumentError(error))
      return { ok: false }
    }

    const nextDocuments = [data, ...documents.filter((item) => item.id !== data.id)]
    setDocuments(nextDocuments)
    if (!offlineMode) {
      try {
        await saveCachedList('cached_documents', user.id, nextDocuments, key)
      } catch {
        toast.error('Document saved, but the offline cache could not be updated.')
      }
    }
    draft.clear()
    toast.success('Document saved.')
    return { ok: true }
  }

  async function handleDelete() {
    if (!preview) return
    setDeleting(true)
    const { error } = await deleteDocument(preview)
    setDeleting(false)

    if (error) {
      toast.error(friendlyDocumentError(error))
      return
    }

    const nextDocuments = documents.filter((item) => item.id !== preview.id)
    setDocuments(nextDocuments)
    if (!offlineMode) {
      try {
        await saveCachedList('cached_documents', user.id, nextDocuments, key)
      } catch {
        toast.error('Document deleted, but the offline cache could not be updated.')
      }
    }
    setPreview(null)
    toast.success('Document deleted.')
  }

  return (
    <main className="screen-pad">
      {offlineMode ? <OfflineBadge /> : null}
      <ScreenHeader
        title="Documents"
        subtitle={`${documents.length} file${documents.length === 1 ? '' : 's'} in your vault.`}
      />

      {loading ? (
        <div className="grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((slot) => (
            <div key={slot} className="glass-panel h-44 animate-pulse rounded-3xl" />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <div className="glass-panel rounded-3xl px-5 py-12 text-center">
          <p className="text-sm font-medium text-white">No documents yet</p>
          <p className="mt-1 text-sm text-slate-400">Tap + to add an image or PDF.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {documents.map((doc) => {
            const pdf = isPdfFile(doc.file_url)
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setPreview(doc)}
                className="glass-panel overflow-hidden rounded-3xl text-left transition-transform duration-200 active:scale-[0.98]"
              >
                {pdf ? (
                  <div className="flex h-28 items-center justify-center bg-gradient-to-br from-blue-500/30 to-cyan-400/10">
                    <FileText className="text-white/80" size={32} />
                  </div>
                ) : (
                  <div className="flex h-28 items-center justify-center bg-gradient-to-br from-blue-500/30 to-cyan-400/10">
                    <FileImage className="text-white/80" size={32} />
                  </div>
                )}
                <div className="px-3 py-3">
                  <p className="truncate text-sm font-medium text-white">{doc.title}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-400">{doc.category}</p>
                </div>
              </button>
            )
          })}
        </div>
      )}

      <Fab label="Add Document" onClick={() => draft.setOpen(true)} />

      <AddDocumentSheet
        open={draft.open}
        busy={uploading}
        onClose={() => draft.setOpen(false)}
        onSubmit={handleUpload}
      />

      <DocumentPreview
        doc={preview}
        encryptionKey={key}
        busy={deleting}
        onClose={() => setPreview(null)}
        onDelete={handleDelete}
      />
    </main>
  )
}

function OfflineBadge() {
  return (
    <p className="mb-4 w-fit rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1 text-xs font-medium text-amber-200">
      Offline Mode
    </p>
  )
}
