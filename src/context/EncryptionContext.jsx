import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  createEncryptionSalt,
  decryptText,
  encryptText,
  getEncryptionKey,
  isEncryptedText,
  MIN_PASSPHRASE_LENGTH,
} from '../lib/encryption.js'
import { supabase } from '../lib/supabaseClient.js'
import { useAuth } from './AuthContext.jsx'
import { useLock } from './LockContext.jsx'

const EncryptionContext = createContext(null)
const VERIFIER = 'SecureVault encryption key verification v1'

export function EncryptionProvider({ children }) {
  const { user } = useAuth()
  const { locked } = useLock()
  const [key, setKey] = useState(null)

  useEffect(() => {
    setKey(null)
  }, [user?.id, locked])

  const unlockWithPassphrase = useCallback(
    async (passphrase) => {
      if (!user?.id) throw new Error('Sign in to unlock encryption.')
      if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
        throw new Error('Please enter at least 8 characters.')
      }

      const metadata = user.user_metadata || {}
      const savedSalt = metadata.securevault_e2ee_salt
      const verifier = metadata.securevault_e2ee_verifier
      if (savedSalt && !verifier) {
        throw new Error(
          'The saved encryption verifier is missing. The passphrase cannot be reset safely.',
        )
      }

      const salt = savedSalt || createEncryptionSalt()
      const activeKey = await getEncryptionKey(user.id, passphrase, salt)

      if (verifier) {
        if (!isEncryptedText(verifier)) {
          throw new Error('The saved encryption verifier is invalid.')
        }
        if (decryptText(verifier, activeKey) !== VERIFIER) {
          throw new Error('That encryption passphrase is incorrect.')
        }
      }

      if (!savedSalt) {
        const nextMetadata = {
          ...metadata,
          securevault_e2ee_salt: salt,
          securevault_e2ee_verifier: encryptText(VERIFIER, activeKey),
        }
        const { error } = await supabase.auth.updateUser({ data: nextMetadata })
        if (error) throw error
      }
      setKey(activeKey)
    },
    [user],
  )

  const value = useMemo(
    () => ({ key, unlockWithPassphrase }),
    [key, unlockWithPassphrase],
  )

  return <EncryptionContext.Provider value={value}>{children}</EncryptionContext.Provider>
}

export function useEncryption() {
  const context = useContext(EncryptionContext)
  if (!context) {
    throw new Error('useEncryption must be used within EncryptionProvider')
  }
  return context
}
