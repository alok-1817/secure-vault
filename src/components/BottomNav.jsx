import { NavLink } from 'react-router-dom'
import { FileText, Home, KeyRound, Music, Settings } from 'lucide-react'

const tabs = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/passwords', label: 'Passwords', icon: KeyRound },
  { to: '/music', label: 'Music', icon: Music },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function BottomNav() {
  return (
    <nav
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-app -translate-x-1/2 px-3"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="glass-panel grid grid-cols-5 rounded-2xl px-1 py-2 shadow-nav">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              [
                'flex min-w-0 flex-col items-center gap-1 rounded-xl px-0.5 py-1.5 text-[10px] font-medium transition-all duration-300',
                isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={[
                    'flex h-7 w-7 items-center justify-center rounded-full transition-all duration-300',
                    isActive ? 'bg-accent/20 text-accent-bright shadow-[0_0_18px_rgba(59,130,246,0.35)]' : '',
                  ].join(' ')}
                >
                  <Icon size={16} strokeWidth={isActive ? 2.4 : 2} />
                </span>
                <span className="w-full truncate text-center">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
