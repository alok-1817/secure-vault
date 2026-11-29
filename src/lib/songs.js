import { supabase } from './supabaseClient.js'
import { decryptFile, decryptText, encryptFile, encryptText, isEncryptedFile, isEncryptedText } from './encryption.js'

const BUCKET = 'songs'

const friendly = [
  { test: /row-level security|rls/i, text: 'You do not have permission to save this song.' },
  { test: /bucket not found/i, text: 'Storage is not ready. Check that the songs bucket exists.' },
  { test: /payload too large|maximum allowed size|too large/i, text: 'That audio file is too large to upload.' },
  { test: /mime type|not allowed|invalid file/i, text: 'Only MP3, WAV, and M4A files can be uploaded.' },
  { test: /network|failed to fetch/i, text: 'Network error. Check your connection and try again.' },
  { test: /column|schema cache/i, text: 'The songs table is missing an expected field.' },
]

export function friendlySongError(error) {
  const raw = error?.message || String(error || '')
  const match = friendly.find(({ test }) => test.test(raw))
  return match?.text || raw || 'Something went wrong. Please try again.'
}

export function isAudioFile(file) {
  const type = file?.type || ''
  const name = file?.name || ''
  return (
    type.startsWith('audio/') ||
    /\.(mp3|wav|m4a)$/i.test(name)
  )
}

function storagePathFromUrl(fileUrl) {
  if (!fileUrl) return null
  try {
    const url = new URL(fileUrl)
    const marker = '/storage/v1/object/public/songs/'
    const idx = url.pathname.indexOf(marker)
    if (idx === -1) return null
    return decodeURIComponent(url.pathname.slice(idx + marker.length))
  } catch {
    return null
  }
}

export async function listSongs(userId, encryptionKey) {
  const scoped = () => {
    const query = supabase.from('songs').select('*')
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
    if (!isEncryptedText(row.title)) updates.title = encryptText(row.title || '', encryptionKey)
    if (row.artist && !isEncryptedText(row.artist)) {
      updates.artist = encryptText(row.artist, encryptionKey)
    }

    if (Object.keys(updates).length) {
      const { error } = await supabase.from('songs').update(updates).eq('id', row.id)
      if (error) return { data: null, error }
    }

    data.push({
      ...row,
      title: decryptText(row.title || '', encryptionKey),
      artist: row.artist ? decryptText(row.artist, encryptionKey) : row.artist,
    })
  }
  return { ...result, data }
}

export async function uploadSong({ userId, file, title, artist, encryptionKey }) {
  const extension = file.name.match(/\.[a-z0-9]+$/i)?.[0] || ''
  const path = `${userId}/${crypto.randomUUID()}${extension}`
  const encryptedFile = await encryptFile(file, encryptionKey)
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, encryptedFile, {
    cacheControl: '3600',
    upsert: false,
    contentType: 'application/octet-stream',
  })
  if (uploadError) return { error: uploadError }

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET).getPublicUrl(path)

  const { data, error: insertError } = await supabase
    .from('songs')
    .insert({
      title: encryptText(title, encryptionKey),
      artist: artist ? encryptText(artist, encryptionKey) : null,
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
      artist: data.artist ? decryptText(data.artist, encryptionKey) : data.artist,
    },
  }
}

export async function downloadSongFile(song, encryptionKey) {
  const response = await fetch(song.file_url)
  if (!response.ok) throw new Error('Could not download this song.')

  const blob = await response.blob()
  const bytes = new Uint8Array(await blob.arrayBuffer())
  if (isEncryptedFile(bytes)) {
    return decryptFile(bytes, encryptionKey, audioMimeType(song.file_url))
  }
  if (blob.type === 'application/octet-stream') {
    throw new Error('Encrypted song data is invalid or has an unsupported format.')
  }

  const path = storagePathFromUrl(song.file_url)
  if (!path) throw new Error('Could not securely migrate this song.')
  const encryptedFile = await encryptFile(blob, encryptionKey)
  const { error } = await supabase.storage.from(BUCKET).upload(path, encryptedFile, {
    cacheControl: '3600',
    upsert: true,
    contentType: 'application/octet-stream',
  })
  if (error) throw error
  return blob
}

export async function deleteSong(song) {
  const path = storagePathFromUrl(song.file_url)
  if (path) {
    const { error: storageError } = await supabase.storage.from(BUCKET).remove([path])
    if (storageError) return { error: storageError }
  }
  const { error } = await supabase.from('songs').delete().eq('id', song.id)
  return { error }
}

function audioMimeType(fileUrl) {
  const extension = String(fileUrl).split('?')[0].split('.').pop()?.toLowerCase()
  const types = {
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    m4a: 'audio/mp4',
  }
  return types[extension] || 'application/octet-stream'
}
