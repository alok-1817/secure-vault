import { ExternalLink, Headphones, X } from 'lucide-react'

export default function MusicPlayChoice({ song, onClose, onInApp, onDownload }) {
  if (!song) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 px-3 pb-6 pt-10 backdrop-blur-md sm:items-center">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="music-play-choice-title"
        className="glass-panel w-full max-w-app rounded-3xl p-5 shadow-2xl"
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 id="music-play-choice-title" className="text-lg font-semibold text-white">
              How do you want to play this?
            </h2>
            <p className="mt-1 truncate text-sm text-slate-400">{song.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/5 p-2 text-slate-300"
            aria-label="Close playback options"
          >
            <X size={18} />
          </button>
        </div>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onInApp}
            className="flex w-full items-center gap-3 rounded-2xl bg-accent px-4 py-4 text-left text-sm font-semibold text-white"
          >
            <Headphones size={18} />
            Play in Secure Vault
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-left text-sm font-semibold text-white"
          >
            <            ExternalLink size={18} />
            Download for external playback
          </button>
        </div>
      </section>
    </div>
  )
}
