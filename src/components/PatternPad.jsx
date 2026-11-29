import { useEffect, useRef, useState } from 'react'

const SIZE = 280
const HIT = 28

function pointFor(index) {
  const col = index % 3
  const row = Math.floor(index / 3)
  const inset = 42
  const span = SIZE - inset * 2
  return { x: inset + col * (span / 2), y: inset + row * (span / 2) }
}

function midpoint(from, to) {
  const fromRow = Math.floor(from / 3)
  const fromCol = from % 3
  const toRow = Math.floor(to / 3)
  const toCol = to % 3
  if ((fromRow + toRow) % 2 !== 0 || (fromCol + toCol) % 2 !== 0) return null
  return ((fromRow + toRow) / 2) * 3 + (fromCol + toCol) / 2
}

export default function PatternPad({ disabled, resetKey, onComplete }) {
  const boardRef = useRef(null)
  const pathRef = useRef([])
  const [path, setPath] = useState([])
  const [cursor, setCursor] = useState(null)
  const drawing = useRef(false)

  useEffect(() => {
    pathRef.current = []
    setPath([])
    setCursor(null)
    drawing.current = false
  }, [resetKey])

  function localPoint(event) {
    const rect = boardRef.current.getBoundingClientRect()
    const scale = SIZE / rect.width
    return {
      x: (event.clientX - rect.left) * scale,
      y: (event.clientY - rect.top) * scale,
    }
  }

  function nearest(point) {
    let best = null
    let bestDist = HIT
    for (let index = 0; index < 9; index += 1) {
      const dot = pointFor(index)
      const dist = Math.hypot(dot.x - point.x, dot.y - point.y)
      if (dist <= bestDist) {
        best = index
        bestDist = dist
      }
    }
    return best
  }

  function addDot(index) {
    const current = pathRef.current
    if (current.includes(index)) return
    const last = current[current.length - 1]
    const next = [...current]
    if (last !== undefined) {
      const middle = midpoint(last, index)
      if (middle !== null && !next.includes(middle)) next.push(middle)
    }
    next.push(index)
    pathRef.current = next
    setPath(next)
  }

  function start(event) {
    if (disabled) return
    drawing.current = true
    boardRef.current.setPointerCapture(event.pointerId)
    const hit = nearest(localPoint(event))
    pathRef.current = []
    setPath([])
    setCursor(null)
    if (hit !== null) addDot(hit)
  }

  function move(event) {
    if (!drawing.current || disabled) return
    const point = localPoint(event)
    setCursor(point)
    const hit = nearest(point)
    if (hit !== null) addDot(hit)
  }

  function end() {
    if (!drawing.current) return
    drawing.current = false
    setCursor(null)
    const secret = pathRef.current.join('-')
    pathRef.current = []
    setPath([])
    if (secret) onComplete(secret)
  }

  const last = path.length ? pointFor(path[path.length - 1]) : null
  const line = path.map((index) => pointFor(index))

  return (
    <div
      ref={boardRef}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      className="glass-panel relative mx-auto aspect-square w-full max-w-[280px] touch-none select-none rounded-3xl"
    >
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full">
        {line.length > 1 ? (
          <polyline
            points={line.map((dot) => `${dot.x},${dot.y}`).join(' ')}
            fill="none"
            stroke="#5BA3FF"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {last && cursor ? (
          <line
            x1={last.x}
            y1={last.y}
            x2={cursor.x}
            y2={cursor.y}
            stroke="#5BA3FF"
            strokeOpacity="0.55"
            strokeWidth="6"
            strokeLinecap="round"
          />
        ) : null}
        {Array.from({ length: 9 }, (_, index) => {
          const dot = pointFor(index)
          const active = path.includes(index)
          return (
            <g key={index}>
              <circle cx={dot.x} cy={dot.y} r="22" fill={active ? 'rgba(59,130,246,0.18)' : 'rgba(255,255,255,0.04)'} />
              <circle
                cx={dot.x}
                cy={dot.y}
                r={active ? 8 : 6}
                fill={active ? '#5BA3FF' : 'rgba(255,255,255,0.55)'}
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
