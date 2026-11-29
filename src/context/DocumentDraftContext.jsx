import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

const CATEGORIES = ['ID Cards', 'Financial', 'Medical', 'Personal', 'Other']
const DocumentDraftContext = createContext(null)

export function DocumentDraftProvider({ children }) {
  const fileRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [fileName, setFileName] = useState('')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])

  const setFile = useCallback((file) => {
    fileRef.current = file
    setFileName(file?.name || '')
  }, [])

  const clear = useCallback(() => {
    fileRef.current = null
    setFileName('')
    setTitle('')
    setCategory(CATEGORIES[0])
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
      category,
      setCategory,
      setFile,
      clear,
    }),
    [open, fileName, title, category, setFile, clear],
  )

  return <DocumentDraftContext.Provider value={value}>{children}</DocumentDraftContext.Provider>
}

export function useDocumentDraft() {
  const context = useContext(DocumentDraftContext)
  if (!context) {
    throw new Error('useDocumentDraft must be used within DocumentDraftProvider')
  }
  return context
}
