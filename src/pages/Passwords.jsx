import { useCallback, useEffect, useState } from 'react'
import { Copy, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react'
import Fab from '../components/Fab.jsx'
import PasswordSheet from '../components/PasswordSheet.jsx'
import ScreenHeader from '../components/ScreenHeader.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useEncryption } from '../context/EncryptionContext.jsx'
import { getCachedList, isNetworkError, saveCachedList } from '../lib/offlineCache.js'
import {
  deletePassword,
  friendlyPasswordError,
  listPasswords,
  savePassword,
} from '../lib/passwords.js'

const ACCENTS = ['#5BA3FF', '#34D399', '#818CF8', '#F472B6', '#FBBF24']

export default function Passwords() {
  const { user } = useAuth()
  const toast = useToast()
  const { key } = useEncryption()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [offlineMode, setOfflineMode] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [revealed, setRevealed] = useState({})
  const [pendingDelete, setPendingDelete] = useState(null)

  const refresh = useCallback(async () => {
    if (!user) return
    let result
    try {
      result = await listPasswords(user.id, key)
    } catch (error) {
      result = { error }
    }
    const { data, error } = result
    if (error) {
      if (isNetworkError(error)) {
        try {
          const cached = await getCachedList('cached_passwords', user.id, key)
          if (cached) {
            setItems(cached)
            setOfflineMode(true)
          } else {
            setOfflineMode(false)
            toast.error(friendlyPasswordError(error))
            setItems([])
          }
        } catch {
          setOfflineMode(false)
          toast.error('Could not read the offline password cache.')
          setItems([])
        }
      } else {
        setOfflineMode(false)
        toast.error(friendlyPasswordError(error))
        setItems([])
      }
    } else {
      const currentItems = data || []
      setItems(currentItems)
      setOfflineMode(false)
      try {
        await saveCachedList('cached_passwords', user.id, currentItems, key)
      } catch {
        toast.error('Passwords loaded, but could not be saved for offline use.')
      }
    }
    setLoading(false)
  }, [toast, user, key])

  useEffect(() => {
    refresh()
  }, [refresh])

  function openCreate() {
    setEditing(null)
    setSheetOpen(true)
  }

  function openEdit(item) {
    setEditing(item)
    setSheetOpen(true)
  }

  async function handleSave({ heading, content }) {
    setBusy(true)
    let result
    try {
      result = await savePassword({
        id: editing?.id,
        userId: user.id,
        heading,
        content,
        encryptionKey: key,
      })
    } catch (error) {
      setBusy(false)
      toast.error(friendlyPasswordError(error))
      return { ok: false }
    }
    setBusy(false)
    const { data, error } = result

    if (error) {
      toast.error(friendlyPasswordError(error))
      return { ok: false }
    }

    const nextItems = (() => {
      if (editing) {
        return items.map((item) => (item.id === data.id ? data : item))
      }
      return [data, ...items.filter((item) => item.id !== data.id)]
    })()
    setItems(nextItems)
    if (!offlineMode) {
      try {
        await saveCachedList('cached_passwords', user.id, nextItems, key)
      } catch {
        toast.error('Password saved, but the offline cache could not be updated.')
      }
    }
    setSheetOpen(false)
    setEditing(null)
    toast.success(editing ? 'Password updated.' : 'Password saved.')
    return { ok: true }
  }

  async function handleDelete() {
    if (!pendingDelete) return
    setBusy(true)
    const { error } = await deletePassword(pendingDelete.id)
    setBusy(false)

    if (error) {
      toast.error(friendlyPasswordError(error))
      return
    }

    const nextItems = items.filter((item) => item.id !== pendingDelete.id)
    setItems(nextItems)
    if (!offlineMode) {
      try {
        await saveCachedList('cached_passwords', user.id, nextItems, key)
      } catch {
        toast.error('Password deleted, but the offline cache could not be updated.')
      }
    }
    setRevealed((current) => {
      const next = { ...current }
      delete next[pendingDelete.id]
      return next
    })
    setPendingDelete(null)
    toast.success('Password deleted.')
  }

  async function copyContent(value) {
    try {
      await navigator.clipboard.writeText(value)
      toast.success('Copied!')
    } catch {
      toast.error('Could not copy to the clipboard.')
    }
  }

  return (
    <main className="screen-pad">
      {offlineMode ? <OfflineBadge /> : null}
      <ScreenHeader
        title="Passwords"
        subtitle={`${items.length} note${items.length === 1 ? '' : 's'} locked in your vault.`}
      />

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((slot) => (
            <div key={slot} className="glass-panel h-20 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel rounded-3xl px-5 py-12 text-center">
          <p className="text-sm font-medium text-white">No passwords yet</p>
          <p className="mt-1 text-sm text-slate-400">Tap + to add a heading and secret note.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item, index) => {
            const accent = ACCENTS[index % ACCENTS.length]
            const shown = Boolean(revealed[item.id])
            return (
              <li key={item.id}>
                <div className="glass-panel flex w-full items-start gap-3 rounded-2xl px-3 py-3">
                  <span
                    className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-semibold"
                    style={{ backgroundColor: `${accent}33`, color: accent }}
                  >
                    {(item.heading || '?').slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{item.heading}</p>
                    <p className="mt-1 break-all font-mono text-sm tracking-wide text-slate-300">
                      {shown ? item.content : '••••••••'}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <IconButton
                        label={shown ? 'Hide password' : 'Show password'}
                        onClick={() =>
                          setRevealed((current) => ({ ...current, [item.id]: !shown }))
                        }
                      >
                        {shown ? <EyeOff size={15} /> : <Eye size={15} />}
                      </IconButton>
                      <IconButton label="Copy to clipboard" onClick={() => copyContent(item.content)}>
                        <Copy size={15} />
                      </IconButton>
                      <IconButton label="Edit password" onClick={() => openEdit(item)}>
                        <Pencil size={15} />
                      </IconButton>
                      <IconButton label="Delete password" onClick={() => setPendingDelete(item)}>
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <Fab label="Add Password" onClick={openCreate} />

      <PasswordSheet
        open={sheetOpen}
        item={editing}
        busy={busy}
        onClose={() => {
          setSheetOpen(false)
          setEditing(null)
        }}
        onSubmit={handleSave}
      />

      {pendingDelete ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 px-3 pb-6 pt-10 backdrop-blur-sm sm:items-center">
          <div className="glass-panel w-full max-w-app rounded-3xl p-5">
            <h2 className="text-lg font-semibold text-white">Delete password?</h2>
            <p className="mt-2 text-sm text-slate-400">
              “{pendingDelete.heading}” will be removed from your vault.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setPendingDelete(null)}
                className="rounded-2xl bg-white/10 py-3 text-sm font-semibold text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="rounded-2xl bg-rose-500 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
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

function IconButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="rounded-xl bg-white/5 p-2 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
    >
      {children}
    </button>
  )
}
