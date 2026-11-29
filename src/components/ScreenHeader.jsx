export default function ScreenHeader({ eyebrow, title, subtitle }) {
  return (
    <header className="mb-6">
      {eyebrow ? (
        <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-white">
        {title}
      </h1>
      {subtitle ? <p className="mt-1 text-sm text-slate-400">{subtitle}</p> : null}
    </header>
  )
}
