import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

const SongDraftContext = createContext(null)

export function SongDraftProvider({ children }) {
  const fileRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [fileName, setFileName] = useState('')
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')

  const setFile = useCallback((file) => {
    fileRef.current = file
    setFileName(file?.name || '')
  }, [])

  const clear = useCallback(() => {
    fileRef.current = null
    setFileName('')
    setTitle('')
    setArtist('')
    setOpen(false)
  }, [])

  const value = useMemo(
    () => ({
      open,
      setOpen,
      fileRef,
      fileName,
      title,
      setTitle,
      artist,
      setArtist,
      setFile,
      clear,
    }),
    [open, fileName, title, artist, setFile, clear],
  )

  return <SongDraftContext.Provider value={value}>{children}</SongDraftContext.Provider>
}

export function useSongDraft() {
  const context = useContext(SongDraftContext)
  if (!context) throw new Error('useSongDraft must be used within SongDraftProvider')
  return context
}
