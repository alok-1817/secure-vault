const KEYS = {
  enabled: 'securevault.lock.enabled',
  salt: 'securevault.pin.salt',
  hash: 'securevault.pin.hash',
  length: 'securevault.pin.length',
  type: 'securevault.lock.type',
  credential: 'securevault.webauthn.id',
}

function bytesToB64(bytes) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let binary = ''
  view.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  return btoa(binary)
}

function b64ToBytes(value) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
}

export function isLockEnabled() {
  const stored = localStorage.getItem(KEYS.enabled)
  return stored === null ? true : stored === '1'
}

export function setLockEnabled(enabled) {
  localStorage.setItem(KEYS.enabled, enabled ? '1' : '0')
}

export function hasStoredPin() {
  return Boolean(localStorage.getItem(KEYS.hash) && localStorage.getItem(KEYS.salt))
}

export function storedLockType() {
  const stored = localStorage.getItem(KEYS.type)
  if (stored === 'pin4' || stored === 'pin6' || stored === 'pattern') return stored
  return storedPinLength() === 4 ? 'pin4' : 'pin6'
}

export function storedPinLength() {
  const type = localStorage.getItem(KEYS.type)
  if (type === 'pin4') return 4
  if (type === 'pin6') return 6
  return Number(localStorage.getItem(KEYS.length) || 6)
}

export function pinLengthFor(type) {
  return type === 'pin4' ? 4 : 6
}

export async function hashPin(pin, saltBytes) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations: 120000 },
    key,
    256,
  )
  return bytesToB64(bits)
}

export async function saveLock(type, secret) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await hashPin(secret, salt)
  localStorage.setItem(KEYS.salt, bytesToB64(salt))
  localStorage.setItem(KEYS.hash, hash)
  localStorage.setItem(KEYS.type, type)
  localStorage.setItem(KEYS.length, type === 'pin4' ? '4' : type === 'pin6' ? '6' : '0')
  setLockEnabled(true)
}

export async function savePin(pin) {
  const type = pin.length === 4 ? 'pin4' : 'pin6'
  await saveLock(type, pin)
}

export async function verifyPin(pin) {
  const salt = localStorage.getItem(KEYS.salt)
  const hash = localStorage.getItem(KEYS.hash)
  if (!salt || !hash) return false
  const next = await hashPin(pin, b64ToBytes(salt))
  return next === hash
}

export function clearPin() {
  localStorage.removeItem(KEYS.salt)
  localStorage.removeItem(KEYS.hash)
  localStorage.removeItem(KEYS.length)
  localStorage.removeItem(KEYS.type)
  localStorage.removeItem(KEYS.credential)
}

export function storedCredentialId() {
  const value = localStorage.getItem(KEYS.credential)
  return value ? b64ToBytes(value) : null
}

export function saveCredentialId(id) {
  const bytes = id instanceof ArrayBuffer ? new Uint8Array(id) : new Uint8Array(id)
  localStorage.setItem(KEYS.credential, bytesToB64(bytes))
}

export async function biometricAvailable() {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) return false
  try {
    if (PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
    }
  } catch {
    return false
  }
  return true
}

function randomChallenge() {
  return crypto.getRandomValues(new Uint8Array(32))
}

export async function enrollBiometric(userId = 'vault-user') {
  const userBytes = new TextEncoder().encode(userId).slice(0, 32)
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: randomChallenge(),
      rp: { name: 'SecureVault', id: window.location.hostname },
      user: {
        id: userBytes,
        name: 'securevault',
        displayName: 'SecureVault',
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
    },
  })
  if (!credential) throw new Error('Biometric setup was cancelled.')
  saveCredentialId(credential.rawId)
  return true
}

export async function unlockWithBiometric() {
  const allow = storedCredentialId()
  const credential = await navigator.credentials.get({
    publicKey: {
      challenge: randomChallenge(),
      timeout: 60000,
      userVerification: 'required',
      ...(allow
        ? { allowCredentials: [{ id: allow, type: 'public-key', transports: ['internal'] }] }
        : {}),
    },
  })
  if (!credential) throw new Error('Biometric unlock was cancelled.')
  if (!allow) saveCredentialId(credential.rawId)
  return true
}
