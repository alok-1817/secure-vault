import { Download, Play, Trash2 } from 'lucide-react'

export default function SongPlayer({
  song,
  active,
  onChoosePlayback,
  onDownload,
  onDelete,
  downloading,
}) {
  return (
    <article className="glass-panel rounded-3xl p-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onChoosePlayback}
          aria-label="Choose playback option"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-fab"
        >
          <Play size={18} className="ml-0.5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{song.title}</p>
          <p className="truncate text-xs text-slate-400">{song.artist || 'Unknown artist'}</p>
        </div>
        <button
          type="button"
          aria-label="Download song"
          onClick={onDownload}
          disabled={downloading}
          className="rounded-xl bg-white/5 p-2 text-slate-200 disabled:opacity-50"
        >
          <Download size={16} />
        </button>
        <button
          type="button"
          aria-label="Delete song"
          onClick={onDelete}
          className="rounded-xl bg-rose-500/10 p-2 text-rose-300"
        >
          <Trash2 size={16} />
        </button>
      </div>
      {active ? <p className="mt-3 text-xs font-medium text-accent-bright">In Secure Vault player</p> : null}
    </article>
  )
}
