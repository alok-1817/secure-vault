import { Plus } from 'lucide-react'

export default function Fab({ label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="fixed bottom-[6.25rem] right-[max(1.25rem,calc((100vw-430px)/2+1.25rem))] z-30 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-fab transition-transform duration-200 hover:scale-105 active:scale-95"
    >
      <Plus size={24} strokeWidth={2.4} />
    </button>
  )
}
