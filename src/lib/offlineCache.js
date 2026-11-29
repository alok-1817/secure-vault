import localforage from 'localforage'
import { decryptText, encryptText, isEncryptedText } from './encryption.js'

const NETWORK_ERROR = /network|fetch|offline|timeout|load failed|connection|econn/i

export function isNetworkError(error) {
  return (
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    NETWORK_ERROR.test(error?.message || String(error || ''))
  )
}

export async function saveCachedList(key, userId, items, encryptionKey) {
  const encrypted = encryptText(JSON.stringify(items), encryptionKey)
  await userCache(userId).setItem(key, encrypted)
}

export async function getCachedList(key, userId, encryptionKey) {
  const cache = userCache(userId)
  const stored = await cache.getItem(key)
  if (Array.isArray(stored)) {
    await cache.removeItem(key)
    return null
  }
  if (!isEncryptedText(stored)) return null
  const items = JSON.parse(decryptText(stored, encryptionKey))
  if (!Array.isArray(items)) throw new Error('The offline cache has an invalid format.')
  return items
}

function userCache(userId) {
  return localforage.createInstance({ name: `SecureVault-${userId}` })
}
