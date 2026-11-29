import CryptoJS from 'crypto-js/core.js'
import 'crypto-js/aes.js'
import 'crypto-js/hmac-sha256.js'

const TEXT_PREFIX = 'securevault:e2ee:v1:'
const MAGIC = [0x53, 0x56, 0x4c, 0x54, 0x01]
const IV_LENGTH = 16
const TAG_LENGTH = 32
const KDF_ITERATIONS = 600000
export const MIN_PASSPHRASE_LENGTH = 8

function bytesToWordArray(bytes) {
  const words = []
  for (let index = 0; index < bytes.length; index += 1) {
    words[index >>> 2] |= bytes[index] << (24 - (index % 4) * 8)
  }
  return CryptoJS.lib.WordArray.create(words, bytes.length)
}

function wordArrayToBytes(wordArray) {
  const bytes = new Uint8Array(wordArray.sigBytes)
  for (let index = 0; index < wordArray.sigBytes; index += 1) {
    bytes[index] = (wordArray.words[index >>> 2] >>> (24 - (index % 4) * 8)) & 0xff
  }
  return bytes
}

function concatenate(...parts) {
  const result = new Uint8Array(parts.reduce((length, part) => length + part.length, 0))
  let offset = 0
  for (const part of parts) {
    result.set(part, offset)
    offset += part.length
  }
  return result
}

function toBase64(bytes) {
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000))
  }
  return btoa(binary)
}

function fromBase64(value) {
  const binary = atob(value)
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

export async function getEncryptionKey(userId, passphrase, salt) {
  if (!userId || !passphrase || !salt) {
    throw new Error('An account ID, encryption passphrase, and salt are required.')
  }

  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: new TextEncoder().encode(`securevault:e2ee:v1:${userId}:${salt}`),
      iterations: KDF_ITERATIONS,
    },
    material,
    512,
  )
  const bytes = new Uint8Array(bits)
  return {
    encryption: bytesToWordArray(bytes.subarray(0, 32)),
    authentication: bytesToWordArray(bytes.subarray(32)),
  }
}

export function createEncryptionSalt() {
  return toBase64(crypto.getRandomValues(new Uint8Array(16)))
}

export function isEncryptedText(value) {
  return typeof value === 'string' && value.startsWith(TEXT_PREFIX)
}

export function encryptText(value, key) {
  const ciphertext = encryptBytes(new TextEncoder().encode(value), key)
  return `${TEXT_PREFIX}${toBase64(ciphertext)}`
}

export function decryptText(value, key) {
  if (!isEncryptedText(value)) return value
  const bytes = fromBase64(value.slice(TEXT_PREFIX.length))
  return new TextDecoder().decode(decryptBytes(bytes, key))
}

export function encryptFile(file, key) {
  return file.arrayBuffer().then((buffer) => {
    const encrypted = encryptBytes(new Uint8Array(buffer), key)
    return new Blob([encrypted], { type: 'application/octet-stream' })
  })
}

export function isEncryptedFile(bytes) {
  return (
    bytes.length >= MAGIC.length &&
    MAGIC.every((byte, index) => bytes[index] === byte)
  )
}

export function decryptFile(bytes, key, contentType) {
  if (!isEncryptedFile(bytes)) {
    return new Blob([bytes], { type: contentType || 'application/octet-stream' })
  }
  return new Blob([decryptBytes(bytes, key)], {
    type: contentType || 'application/octet-stream',
  })
}

function encryptBytes(plaintext, key) {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH))
  const ciphertext = wordArrayToBytes(
    CryptoJS.AES.encrypt(bytesToWordArray(plaintext), key.encryption, {
      iv: bytesToWordArray(iv),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    }).ciphertext,
  )
  const authenticated = concatenate(new Uint8Array(MAGIC), iv, ciphertext)
  const tag = wordArrayToBytes(
    CryptoJS.HmacSHA256(bytesToWordArray(authenticated), key.authentication),
  )
  return concatenate(new Uint8Array(MAGIC), iv, tag, ciphertext)
}

function decryptBytes(envelope, key) {
  const headerLength = MAGIC.length + IV_LENGTH + TAG_LENGTH
  if (
    envelope.length < headerLength + 16 ||
    !isEncryptedFile(envelope) ||
    (envelope.length - headerLength) % 16 !== 0
  ) {
    throw new Error('Encrypted data is invalid or has an unsupported format.')
  }

  const ivStart = MAGIC.length
  const tagStart = ivStart + IV_LENGTH
  const ciphertextStart = tagStart + TAG_LENGTH
  const iv = envelope.subarray(ivStart, tagStart)
  const tag = envelope.subarray(tagStart, ciphertextStart)
  const ciphertext = envelope.subarray(ciphertextStart)
  const authenticated = concatenate(
    envelope.subarray(0, MAGIC.length),
    iv,
    ciphertext,
  )
  const expectedTag = wordArrayToBytes(
    CryptoJS.HmacSHA256(bytesToWordArray(authenticated), key.authentication),
  )

  let difference = 0
  for (let index = 0; index < TAG_LENGTH; index += 1) {
    difference |= tag[index] ^ expectedTag[index]
  }
  if (difference !== 0) {
    throw new Error('Could not decrypt this data. Check your encryption passphrase.')
  }

  const plaintext = CryptoJS.AES.decrypt(
    { ciphertext: bytesToWordArray(ciphertext) },
    key.encryption,
    {
      iv: bytesToWordArray(iv),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    },
  )
  return wordArrayToBytes(plaintext)
}
