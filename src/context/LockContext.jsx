import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  biometricAvailable,
  enrollBiometric,
  hasStoredPin,
  isLockEnabled,
  saveLock,
  savePin,
  setLockEnabled,
  storedCredentialId,
  storedLockType,
  unlockWithBiometric,
  verifyPin,
} from '../lib/pin.js'
import { useAuth } from './AuthContext.jsx'

const LockContext = createContext(null)

export function LockProvider({ children }) {
  const { user } = useAuth()
  const [enabled, setEnabled] = useState(() => isLockEnabled())
  const [hasPin, setHasPin] = useState(() => hasStoredPin())
  const [locked, setLocked] = useState(() => isLockEnabled())
  const [supportsBiometric, setSupportsBiometric] = useState(false)
  const [lockType, setLockType] = useState(() => storedLockType())
  const activityRef = useRef({ picker: false, upload: false })

  const beginFilePicker = useCallback(() => {
    activityRef.current.picker = true
  }, [])

  const endFilePicker = useCallback(() => {
    activityRef.current.picker = false
  }, [])

  const beginUpload = useCallback(() => {
    activityRef.current.upload = true
  }, [])

  const endUpload = useCallback(() => {
    activityRef.current.upload = false
  }, [])

  useEffect(() => {
    biometricAvailable().then(setSupportsBiometric)
  }, [])

  useEffect(() => {
    if (!user) {
      setLocked(isLockEnabled())
    }
  }, [user])

  useEffect(() => {
    function lockIfIdle() {
      if (activityRef.current.picker || activityRef.current.upload) return
      if (isLockEnabled() && hasStoredPin()) setLocked(true)
    }

    function onVisibility() {
      if (document.hidden) lockIfIdle()
    }

    function onPageHide() {
      lockIfIdle()
    }

    function onFocus() {
      if (activityRef.current.picker || activityRef.current.upload) {
        setLocked(false)
      }
    }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('focus', onFocus)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  const value = useMemo(
    () => ({
      enabled,
      hasPin,
      locked,
      supportsBiometric,
      lockType,
      beginFilePicker,
      endFilePicker,
      beginUpload,
      endUpload,
      unlock: () => setLocked(false),
      lock: () => {
        if (isLockEnabled() && hasStoredPin()) setLocked(true)
      },
      setEnabled: (next) => {
        setLockEnabled(next)
        setEnabled(next)
        if (next && !hasStoredPin()) {
          setLocked(true)
        }
        if (!next) {
          setLocked(false)
        }
      },
      setupPin: async (pin) => {
        await savePin(pin)
        setLockType(pin.length === 4 ? 'pin4' : 'pin6')
        setHasPin(true)
        setEnabled(true)
        setLocked(false)
      },
      setupLock: async (type, secret) => {
        await saveLock(type, secret)
        setLockType(type)
        setHasPin(true)
        setEnabled(true)
        setLocked(false)
      },
      checkPin: async (pin) => {
        const ok = await verifyPin(pin)
        if (ok) setLocked(false)
        return ok
      },
      tryBiometric: async (userId) => {
        try {
          if (!storedCredentialId()) {
            await enrollBiometric(userId)
            setLocked(false)
            return { ok: true }
          }
          await unlockWithBiometric()
          setLocked(false)
          return { ok: true }
        } catch (error) {
          return { ok: false, error }
        }
      },
    }),
    [enabled, hasPin, locked, supportsBiometric, lockType, beginFilePicker, endFilePicker, beginUpload, endUpload],
  )

  return <LockContext.Provider value={value}>{children}</LockContext.Provider>
}

export function useLock() {
  const context = useContext(LockContext)
  if (!context) {
    throw new Error('useLock must be used within LockProvider')
  }
  return context
}
