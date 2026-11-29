import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')

function crc32(buf) {
  let crc = 0xffffffff
  for (const byte of buf) {
    crc ^= byte
    for (let i = 0; i < 8; i += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type)
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])))
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

function roundedRect(px, py, x, y, w, h, r) {
  const dx = Math.max(Math.abs(px - (x + w / 2)) - w / 2 + r, 0)
  const dy = Math.max(Math.abs(py - (y + h / 2)) - h / 2 + r, 0)
  return dx * dx + dy * dy <= r * r || (px >= x + r && px <= x + w - r && py >= y && py <= y + h) || (py >= y + r && py <= y + h - r && px >= x && px <= x + w)
}

function makePng(size) {
  const bg = [7, 8, 12, 255]
  const blue = [59, 130, 246, 255]
  const dark = [7, 8, 12, 255]
  const raw = Buffer.alloc((size * 4 + 1) * size)

  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1)
    raw[row] = 0
    for (let x = 0; x < size; x += 1) {
      const i = row + 1 + x * 4
      let c = bg
      const bodyX = size * 0.28
      const bodyY = size * 0.42
      const bodyW = size * 0.44
      const bodyH = size * 0.36
      const shackleR = size * 0.16
      const cx = size / 2
      const cy = size * 0.38
      const dist = Math.hypot(x - cx, y - cy)
      const inner = Math.hypot(x - cx, y - cy)
      if (y < cy && dist <= shackleR + size * 0.045 && inner >= shackleR - size * 0.04) {
        c = blue
      }
      if (roundedRect(x, y, bodyX, bodyY, bodyW, bodyH, size * 0.08)) {
        c = blue
      }
      const keyX = cx
      const keyY = bodyY + bodyH * 0.45
      if (Math.hypot(x - keyX, y - keyY) <= size * 0.045) {
        c = dark
      }
      raw[i] = c[0]
      raw[i + 1] = c[1]
      raw[i + 2] = c[2]
      raw[i + 3] = c[3]
    }
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

writeFileSync(join(dir, 'pwa-192.png'), makePng(192))
writeFileSync(join(dir, 'pwa-512.png'), makePng(512))
writeFileSync(join(dir, 'apple-touch-icon.png'), makePng(180))
console.log('Wrote PWA icons')
