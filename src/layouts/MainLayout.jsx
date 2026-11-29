import { Outlet } from 'react-router-dom'
import BottomNav from '../components/BottomNav.jsx'

export default function MainLayout() {
  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-ink-950">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.16),_transparent_52%),radial-gradient(ellipse_at_bottom,_rgba(52,211,153,0.08),_transparent_48%)]"
      />
      <div className="relative mx-auto min-h-dvh w-full max-w-app">
        <Outlet />
        <BottomNav />
      </div>
    </div>
  )
}
