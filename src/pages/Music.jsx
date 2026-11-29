import { useCallback, useEffect, useState } from 'react'
import AddSongSheet from '../components/AddSongSheet.jsx'
import Fab from '../components/Fab.jsx'
import InAppSongPlayer from '../components/InAppSongPlayer.jsx'
import MusicPlayChoice from '../components/MusicPlayChoice.jsx'
import ScreenHeader from '../components/ScreenHeader.jsx'
import SongPlayer from '../components/SongPlayer.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useLock } from '../context/LockContext.jsx'
import { useSongDraft } from '../context/SongDraftContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useEncryption } from '../context/EncryptionContext.jsx'
import { downloadBlobFile } from '../lib/download.js'
import { getCachedList, isNetworkError, saveCachedList } from '../lib/offlineCache.js'
import { deleteSong, downloadSongFile, friendlySongError, listSongs, uploadSong } from '../lib/songs.js'

export default function Music() {
  const { user } = useAuth()
  const toast = useToast()
  const { key } = useEncryption()
  const draft = useSongDraft()
  const { beginUpload, endUpload } = useLock()
  const [songs, setSongs] = useState([])
  const [loading, setLoading] = useState(true)
  const [offlineMode, setOfflineMode] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [choiceSong, setChoiceSong] = useState(null)
  const [activeSong, setActiveSong] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const refresh = useCallback(async () => {
    if (!user) return
    let result
    try {
      result = await listSongs(user.id, key)
    } catch (error) {
      result = { error }
    }
    const { data, error } = result
    if (error) {
      if (isNetworkError(error)) {
        try {
          const cached = await getCachedList('cached_music', user.id, key)
          if (cached) {
            setSongs(cached)
            setOfflineMode(true)
          } else {
            setOfflineMode(false)
            toast.error(friendlySongError(error))
            setSongs([])
          }
        } catch {
          setOfflineMode(false)
          toast.error('Could not read the offline music cache.')
          setSongs([])
        }
      } else {
        setOfflineMode(false)
        toast.error(friendlySongError(error))
        setSongs([])
      }
    } else {
      const currentSongs = data || []
      setSongs(currentSongs)
      setOfflineMode(false)
      try {
        await saveCachedList('cached_music', user.id, currentSongs, key)
      } catch {
        toast.error('Music loaded, but could not be saved for offline use.')
      }
    }
    setLoading(false)
  }, [toast, user, key])

  useEffect(() => {
    refresh()
  }, [refresh])

  async function handleUpload({ file, title, artist }) {
    setUploading(true)
    beginUpload()
    let data
    let error
    try {
      const result = await uploadSong({ userId: user.id, file, title, artist, encryptionKey: key })
      data = result.data
      error = result.error
    } catch (uploadError) {
      error = uploadError
    } finally {
      endUpload()
      setUploading(false)
    }
    if (error) {
      toast.error(friendlySongError(error))
      return { ok: false }
    }
    const nextSongs = [data, ...songs.filter((item) => item.id !== data.id)]
    setSongs(nextSongs)
    if (!offlineMode) {
      try {
        await saveCachedList('cached_music', user.id, nextSongs, key)
      } catch {
        toast.error('Song saved, but the offline cache could not be updated.')
      }
    }
    draft.clear()
    toast.success('Song saved.')
    return { ok: true }
  }

  const reportPlaybackError = useCallback(() => {
    toast.error('Playback could not start.')
  }, [toast])

  useEffect(
    () => () => {
      if (activeSong?.playUrl) URL.revokeObjectURL(activeSong.playUrl)
    },
    [activeSong],
  )

  async function download(song) {
    setDownloadingId(song.id)
    try {
      const file = await downloadSongFile(song, key)
      downloadBlobFile(file, song.title, song.file_url)
      toast.success('Download started.')
    } catch {
      toast.error('Could not securely download this song.')
    } finally {
      setDownloadingId(null)
    }
  }

  async function playInApp(song) {
    if (!song) return
    setDownloadingId(song.id)
    try {
      const file = await downloadSongFile(song, key)
      const playUrl = URL.createObjectURL(file)
      setActiveSong({ ...song, playUrl })
      setChoiceSong(null)
    } catch {
      toast.error('Could not securely load this song for playback.')
    } finally {
      setDownloadingId(null)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    const { error } = await deleteSong(pendingDelete)
    setDeleting(false)
    if (error) {
      toast.error(friendlySongError(error))
      return
    }
    const nextSongs = songs.filter((item) => item.id !== pendingDelete.id)
    setSongs(nextSongs)
    if (!offlineMode) {
      try {
        await saveCachedList('cached_music', user.id, nextSongs, key)
      } catch {
        toast.error('Song deleted, but the offline cache could not be updated.')
      }
    }
    if (activeSong?.id === pendingDelete.id) setActiveSong(null)
    setPendingDelete(null)
    toast.success('Song deleted.')
  }

  return (
    <main className="screen-pad">
      {offlineMode ? <OfflineBadge /> : null}
      <ScreenHeader
        title="Music"
        subtitle={`${songs.length} song${songs.length === 1 ? '' : 's'} in your vault.`}
      />

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((slot) => (
            <div key={slot} className="glass-panel h-28 animate-pulse rounded-3xl" />
          ))}
        </div>
      ) : songs.length === 0 ? (
        <div className="glass-panel rounded-3xl px-5 py-12 text-center">
          <p className="text-sm font-medium text-white">No songs yet</p>
          <p className="mt-1 text-sm text-slate-400">Tap + to add an MP3, WAV, or M4A file.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {songs.map((song) => (
            <li key={song.id}>
              <SongPlayer
                song={song}
                active={activeSong?.id === song.id}
                downloading={downloadingId === song.id}
                onChoosePlayback={() => setChoiceSong(song)}
                onDownload={() => download(song)}
                onDelete={() => setPendingDelete(song)}
              />
            </li>
          ))}
        </ul>
      )}

      <Fab label="Add Song" onClick={() => draft.setOpen(true)} />
      <AddSongSheet
        open={draft.open}
        busy={uploading}
        onClose={() => draft.setOpen(false)}
        onSubmit={handleUpload}
      />

      <MusicPlayChoice
        song={choiceSong}
        onClose={() => setChoiceSong(null)}
        onInApp={() => playInApp(choiceSong)}
        onDownload={() => {
          const song = choiceSong
          setChoiceSong(null)
          void download(song)
        }}
      />
      {activeSong ? (
        <InAppSongPlayer
          key={activeSong.id}
          song={activeSong}
          onClose={() => setActiveSong(null)}
          onPlaybackError={reportPlaybackError}
        />
      ) : null}

      {pendingDelete ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 px-3 pb-6 pt-10 backdrop-blur-sm sm:items-center">
          <div className="glass-panel w-full max-w-app rounded-3xl p-5">
            <h2 className="text-lg font-semibold text-white">Delete song?</h2>
            <p className="mt-2 text-sm text-slate-400">
              “{pendingDelete.title}” will be removed from your vault.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="rounded-2xl bg-white/10 py-3 text-sm font-semibold text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="rounded-2xl bg-rose-500 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {deleting ? 'Deleting…' : 'Delete'}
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
