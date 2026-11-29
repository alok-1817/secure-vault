import { supabase } from './supabaseClient.js'
import { decryptFile, decryptText, encryptFile, encryptText, isEncryptedFile, isEncryptedText } from './encryption.js'

const BUCKET = 'documents'

const friendly = [
  { test: /row-level security|rls/i, text: 'You do not have permission to save this document.' },
  { test: /bucket not found/i, text: 'Storage is not ready. Check that the documents bucket exists.' },
  { test: /payload too large|maximum allowed size|too large/i, text: 'That file is too large to upload.' },
  { test: /mime type|not allowed|invalid file/i, text: 'Only images and PDFs can be uploaded.' },
  { test: /duplicate|already exists/i, text: 'A file with this name already exists. Try again.' },
  { test: /network|failed to fetch/i, text: 'Network error. Check your connection and try again.' },
  { test: /column|schema cache/i, text: 'The documents table is missing an expected field.' },
]

export function friendlyDocumentError(error) {
  const raw = error?.message || String(error || '')
  const match = friendly.find(({ test }) => test.test(raw))
  return match?.text || raw || 'Something went wrong. Please try again.'
}

export function isPdfFile(fileOrUrl, mime = '') {
  const name = typeof fileOrUrl === 'string' ? fileOrUrl : fileOrUrl?.name || ''
  const type = typeof fileOrUrl === 'object' ? fileOrUrl?.type : mime
  return type === 'application/pdf' || /\.pdf(\?|$)/i.test(name)
}

export function storagePathFromUrl(fileUrl) {
  if (!fileUrl) return null
  try {
    const url = new URL(fileUrl)
    const marker = '/storage/v1/object/public/documents/'
    const idx = url.pathname.indexOf(marker)
    if (idx === -1) return null
    return decodeURIComponent(url.pathname.slice(idx + marker.length))
  } catch {
    return null
  }
}

export async function listDocuments(userId, encryptionKey) {
  const scoped = () => {
    const query = supabase.from('documents').select('*')
    return userId ? query.eq('user_id', userId) : query
  }

  const byDate = await scoped().order('created_at', { ascending: false })
  let result = byDate
  if (byDate.error && /created_at/i.test(byDate.error.message)) {
    result = await scoped().order('id', { ascending: false })
  }
  if (result.error) return result

  const data = []
  for (const row of result.data || []) {
    const updates = {}
    for (const field of ['title', 'category']) {
      if (!isEncryptedText(row[field])) {
        updates[field] = encryptText(row[field] || '', encryptionKey)
      }
    }

    if (Object.keys(updates).length) {
      const { error } = await supabase.from('documents').update(updates).eq('id', row.id)
      if (error) return { data: null, error }
    }

    data.push({
      ...row,
      title: decryptText(row.title || '', encryptionKey),
      category: decryptText(row.category || '', encryptionKey),
    })
  }
  return { ...result, data }
}

export async function uploadDocument({ userId, file, title, category, encryptionKey }) {
  const extension = file.name.match(/\.[a-z0-9]+$/i)?.[0] || ''
  const path = `${userId}/${crypto.randomUUID()}${extension}`
  const encryptedFile = await encryptFile(file, encryptionKey)

  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, encryptedFile, {
    cacheControl: '3600',
    upsert: false,
    contentType: 'application/octet-stream',
  })

  if (uploadError) {
    return { error: uploadError }
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET).getPublicUrl(path)

  const { data, error: insertError } = await supabase
    .from('documents')
    .insert({
      title: encryptText(title, encryptionKey),
      category: encryptText(category, encryptionKey),
      file_url: publicUrl,
      user_id: userId,
    })
    .select()
    .single()

  if (insertError) {
    await supabase.storage.from(BUCKET).remove([path])
    return { error: insertError }
  }

  return {
    data: {
      ...data,
      title: decryptText(data.title, encryptionKey),
      category: decryptText(data.category, encryptionKey),
    },
  }
}

export async function downloadDocumentFile(doc, encryptionKey) {
  const response = await fetch(doc.file_url)
  if (!response.ok) throw new Error('Could not download this document.')

  const blob = await response.blob()
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const contentType = documentMimeType(doc.file_url)
  if (isEncryptedFile(bytes)) {
    return decryptFile(bytes, encryptionKey, contentType)
  }
  if (blob.type === 'application/octet-stream') {
    throw new Error('Encrypted document data is invalid or has an unsupported format.')
  }

  const path = storagePathFromUrl(doc.file_url)
  if (!path) throw new Error('Could not securely migrate this document.')
  const encryptedFile = await encryptFile(blob, encryptionKey)
  const { error } = await supabase.storage.from(BUCKET).upload(path, encryptedFile, {
    cacheControl: '3600',
    upsert: true,
    contentType: 'application/octet-stream',
  })
  if (error) throw error
  return blob
}

export async function deleteDocument(doc) {
  const path = storagePathFromUrl(doc.file_url)
  if (path) {
    const { error: storageError } = await supabase.storage.from(BUCKET).remove([path])
    if (storageError) return { error: storageError }
  }

  const { error } = await supabase.from('documents').delete().eq('id', doc.id)
  return { error }
}

function documentMimeType(fileUrl) {
  if (isPdfFile(fileUrl)) return 'application/pdf'
  const extension = String(fileUrl).split('?')[0].split('.').pop()?.toLowerCase()
  const types = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    heic: 'image/heic',
    svg: 'image/svg+xml',
  }
  return types[extension] || 'application/octet-stream'
}
