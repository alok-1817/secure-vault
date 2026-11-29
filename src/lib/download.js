function safeName(title, url) {
  const base = (title || 'file').replace(/[^\w.\- ]+/g, '').trim() || 'file'
  const match = String(url || '')
    .split('?')[0]
    .match(/\.([a-z0-9]+)$/i)
  const ext = match ? `.${match[1]}` : ''
  return base.toLowerCase().endsWith(ext.toLowerCase()) ? base : `${base}${ext}`
}

export function downloadBlobFile(blob, title, sourceUrl) {
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = safeName(title, sourceUrl)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}
