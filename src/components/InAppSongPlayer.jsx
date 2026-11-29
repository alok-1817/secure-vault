import { Pause, Play, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

export default function InAppSongPlayer({ song, onClose, onPlaybackError }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const progress = duration > 0 ? (time / duration) * 100 : 0

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return undefined

    audio.play().catch((error) => {
      if (error?.name !== 'AbortError') onPlaybackError()
    })
    return () => {
      audio.pause()
    }
  }, [song.playUrl, onPlaybackError])

  function togglePlayback() {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      audio.play().catch((error) => {
        if (error?.name !== 'AbortError') onPlaybackError()
      })
    } else {
      audio.pause()
    }
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <section
        aria-label="Secure Vault music player"
        className="glass-panel mx-auto w-full max-w-app rounded-3xl border-white/15 bg-ink-900/95 p-4 shadow-2xl backdrop-blur-2xl"
      >
        <audio
          ref={audioRef}
          src={song.playUrl}
          preload="metadata"
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime || 0)}
          onLoadedMetadata={(event) => {
            const audio = event.currentTarget
            setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlayback}
            aria-label={playing ? 'Pause song' : 'Play song'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white"
          >
            {playing ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{song.title}</p>
            <p className="truncate text-xs text-slate-400">{song.artist || 'Unknown artist'}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close player"
            className="rounded-full bg-white/5 p-2 text-slate-300"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-3">
          <input
            type="range"
            min="0"
            max={duration || 0}
            step="0.1"
            value={Math.min(time, duration || 0)}
            onChange={(event) => {
              const nextTime = Number(event.target.value)
              if (audioRef.current) audioRef.current.currentTime = nextTime
              setTime(nextTime)
            }}
            aria-label="Playback position"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-accent"
            style={{
              background: `linear-gradient(to right, #3B82F6 ${progress}%, rgba(255,255,255,0.12) ${progress}%)`,
            }}
          />
          <div className="mt-1 flex justify-between text-[11px] text-slate-400">
            <span>{formatTime(time)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </section>
    </div>
  )
}
