import { Shield } from 'lucide-react'

export default function Splash() {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-x-hidden bg-ink-950">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.18),_transparent_52%)]"
      />
      <div className="relative flex flex-col items-center gap-3">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/20 text-accent-bright">
          <Shield size={26} />
        </span>
        <p className="text-sm text-slate-400">Opening vault…</p>
      </div>
    </div>
  )
}
