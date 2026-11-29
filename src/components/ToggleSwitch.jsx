export default function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={[
        'relative h-[32px] w-[52px] shrink-0 rounded-full p-[2px] shadow-inner transition-colors duration-300 ease-out',
        'appearance-none border-0 outline-none',
        'focus-visible:ring-2 focus-visible:ring-accent-bright/70 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950',
        checked
          ? 'bg-accent shadow-[inset_0_0_0_1px_rgba(91,163,255,0.35),0_0_18px_rgba(59,130,246,0.35)]'
          : 'bg-white/12 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]',
      ].join(' ')}
    >
      <span
        aria-hidden
        className={[
          'block h-[28px] w-[28px] rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.45)] transition-transform duration-300 ease-out will-change-transform',
          checked ? 'translate-x-[20px]' : 'translate-x-0',
        ].join(' ')}
      />
    </button>
  )
}
