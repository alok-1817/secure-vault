import { supabase } from './supabaseClient.js'
import { decryptText, encryptText, isEncryptedText } from './encryption.js'

const friendly = [
  { test: /row-level security|rls/i, text: 'You do not have permission to save this password.' },
  { test: /network|failed to fetch/i, text: 'Network error. Check your connection and try again.' },
  { test: /column|schema cache/i, text: 'The passwords table is missing an expected field.' },
]

export function friendlyPasswordError(error) {
  const raw = error?.message || String(error || '')
  const match = friendly.find(({ test }) => test.test(raw))
  return match?.text || raw || 'Something went wrong. Please try again.'
}

function scopedList(userId) {
  const query = supabase.from('passwords').select('*')
  return userId ? query.eq('user_id', userId) : query
}

export async function listPasswords(userId, encryptionKey) {
  const byDate = await scopedList(userId).order('created_at', { ascending: false })
  let result = byDate
  if (byDate.error && /created_at/i.test(byDate.error.message)) {
    result = await scopedList(userId).order('id', { ascending: false })
  }
  if (result.error) return result

  const data = []
  for (const row of result.data || []) {
    const updates = {}
    if (!isEncryptedText(row.content)) {
      updates.content = encryptText(row.content || '', encryptionKey)
    }
    if (!isEncryptedText(row.heading)) updates.heading = encryptText(row.heading || '', encryptionKey)

    if (Object.keys(updates).length) {
      const { error } = await supabase.from('passwords').update(updates).eq('id', row.id)
      if (error) return { data: null, error }
    }

    data.push({
      ...row,
      heading: decryptText(row.heading || '', encryptionKey),
      content: decryptText(row.content || '', encryptionKey),
    })
  }
  return { ...result, data }
}

export async function savePassword({ id, userId, heading, content, encryptionKey }) {
  const encryptedHeading = encryptText(heading, encryptionKey)
  const encryptedContent = encryptText(content, encryptionKey)

  if (id) {
    const result = await supabase
      .from('passwords')
      .update({ heading: encryptedHeading, content: encryptedContent })
      .eq('id', id)
      .select()
      .single()
    return {
      ...result,
      data: result.data
        ? {
            ...result.data,
            heading: decryptText(result.data.heading, encryptionKey),
            content: decryptText(result.data.content, encryptionKey),
          }
        : result.data,
    }
  }

  const result = await supabase
    .from('passwords')
    .insert({ heading: encryptedHeading, content: encryptedContent, user_id: userId })
    .select()
    .single()
  return {
    ...result,
    data: result.data
      ? {
          ...result.data,
          heading: decryptText(result.data.heading, encryptionKey),
          content: decryptText(result.data.content, encryptionKey),
        }
      : result.data,
  }
}

export async function deletePassword(id) {
  return supabase.from('passwords').delete().eq('id', id)
}
